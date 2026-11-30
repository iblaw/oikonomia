"""HealthCap REST API.

Run:   uvicorn api.main:app --reload            (then open http://localhost:8000/docs)
Auth:  set HEALTHCAP_API_KEY to require an `X-API-Key` header on every call (except /health).

Every endpoint takes a `dataset` id ("default" = the bundled hackathon data). Upload a
new dataset with POST /datasets and the same models and findings run on it.
"""
import os
from functools import lru_cache
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from healthcap import config as C, datasets, insights as ins
from healthcap.data import load, region_label
from healthcap.forecast import rollup

app = FastAPI(
    title="HealthCap API",
    version="1.0.0",
    description="Capacity strain, forecasts, resource efficiency, supply and environmental insights for "
                "health systems (SDG 12). All figures in the bundled dataset are synthetic.",
)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


def auth(x_api_key: Optional[str] = Header(default=None)):
    key = os.environ.get("HEALTHCAP_API_KEY")
    if key and x_api_key != key:
        raise HTTPException(401, "Missing or wrong X-API-Key header")


def _paths(dataset):
    try:
        return datasets.paths(dataset)
    except KeyError:
        raise HTTPException(404, f"Unknown dataset '{dataset}'. See GET /datasets.")


def _json(df):
    return df.replace({np.nan: None}).round(3).to_dict(orient="records")


@lru_cache(maxsize=32)
def _report(dataset, focus, los_cut):
    d, o = _paths(dataset)
    return ins.build(d, o, focus, los_cut)


def _csv(dataset, name):
    return pd.read_csv(_paths(dataset)[1] / name)


DS = Query("default", description="Dataset id from GET /datasets")


# ------------------------------------------------------------------ meta
@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}


@app.get("/datasets", tags=["datasets"], dependencies=[Depends(auth)])
def list_datasets():
    return datasets.list_datasets()


@app.post("/datasets", tags=["datasets"], dependencies=[Depends(auth)], status_code=201)
async def upload_dataset(files: list[UploadFile] = File(..., description="The five CSVs, or one .zip"),
                         name: str = Form("Uploaded dataset"), synthetic: bool = Form(False)):
    """Validate, model and register a new dataset. Takes about 20 seconds."""
    content = {f.filename: await f.read() for f in files}
    try:
        meta, summary = datasets.create(content, name=name, synthetic=synthetic, log=lambda *_: None)
    except ValueError as e:
        raise HTTPException(422, {"errors": e.args[0] if isinstance(e.args[0], list) else [str(e)]})
    return {"dataset": meta, "summary": {k: v for k, v in summary.items() if k != "periods"}}


@app.delete("/datasets/{dataset_id}", tags=["datasets"], dependencies=[Depends(auth)])
def delete_dataset(dataset_id: str):
    try:
        datasets.delete(dataset_id)
    except (KeyError, ValueError) as e:
        raise HTTPException(400, str(e))
    _report.cache_clear()
    return {"deleted": dataset_id}


# ------------------------------------------------------------------ board view
@app.get("/findings", tags=["insights"], dependencies=[Depends(auth)])
def findings(dataset: str = DS, focus: Optional[str] = Query(None, description="ISO3 code of the focus country, e.g. GBR"),
             los_cut: float = Query(C.LOS_CUT_DAYS, ge=0, le=3, description="Length-of-stay cut in days for the scenario")):
    """Executive findings (3-5, each with its number), the board recommendation and the dataset's periods."""
    r = _report(dataset, focus, los_cut)
    return {k: r[k] for k in ("dataset", "focus", "recommendation", "findings")}


@app.get("/insights", tags=["insights"], dependencies=[Depends(auth)])
def actions(dataset: str = DS, focus: Optional[str] = None,
            region: Optional[str] = Query(None, description="WHO region, e.g. Europe, Africa, Americas")):
    """Actionable recommendations with evidence and caveats, plus one recommendation per WHO region."""
    r = _report(dataset, focus, C.LOS_CUT_DAYS)
    ra = r["regional_actions"]
    if region:
        ra = [a for a in ra if a["region"].lower() == region.lower()]
        if not ra:
            raise HTTPException(404, f"Unknown region '{region}'")
    return {"recommendation": r["recommendation"], "actions": r["actions"], "regional_actions": ra, "caveats": r["caveats"]}


@app.get("/method", tags=["insights"], dependencies=[Depends(auth)])
def method(dataset: str = DS, focus: Optional[str] = None):
    """Measure, filter, period, grouping and formula behind every headline number."""
    return _report(dataset, focus, C.LOS_CUT_DAYS)["method"]


@app.get("/regions", tags=["insights"], dependencies=[Depends(auth)])
def regions(dataset: str = DS,
            view: str = Query("capacity", pattern="^(capacity|supply|waste|environment)$"),
            level: str = Query("region", pattern="^(region|country)$")):
    """Detailed analysis by WHO region (or country): capacity, supply availability, wastage and procurement,
    or environmental impact."""
    r = _report(dataset, None, C.LOS_CUT_DAYS)
    return r["regional"][view]["by_region" if level == "region" else "by_country"]


# ------------------------------------------------------------------ models
@app.get("/strain", tags=["models"], dependencies=[Depends(auth)])
def strain(dataset: str = DS, country: Optional[str] = Query(None, description="ISO3 filter"),
           region: Optional[str] = Query(None, description="WHO region filter, e.g. Europe"),
           group: Optional[str] = Query(None, description="Resilient | Stretched | Under strain")):
    """Latest-year strain score (0-100), group and main driver for every health region."""
    s = _csv(dataset, "region_strain_latest.csv")
    s["region"] = s.who_region.map(region_label)
    if country:
        s = s[s.iso3 == country.upper()]
    if region:
        s = s[s.region.str.lower() == region.lower()]
    if group:
        s = s[s.strain_group == group]
    cols = ["system_code", "country_name", "iso3", "region", "strain_score", "strain_group", "main_driver",
            "icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks", "vacancy_rate_pct", "burnout_index"]
    return _json(s.sort_values("strain_score", ascending=False)[cols])


@app.get("/forecast", tags=["models"], dependencies=[Depends(auth)])
def forecast(dataset: str = DS, system_code: Optional[str] = Query(None, description="e.g. GBR-R01"),
             country: Optional[str] = Query(None, description="ISO3; population-weighted country forecast"),
             region: Optional[str] = Query(None, description="WHO region; simple mean of its countries"),
             target: str = Query("elective_wait_weeks", pattern="^(elective_wait_weeks|ed_4hr_pct|icu_occupancy_pct)$")):
    """Next 4 quarters with 80% intervals, for one health region or a whole country."""
    d, _ = _paths(dataset)
    country_t, date, system, perf, _ = load(d)
    fc = _csv(dataset, "forecast_next.csv")
    if system_code:
        level, key = "health_region", system_code
    elif country:
        level, key = "country", country.upper()
    elif region:
        level, key = "who_region", next((r for r in country_t.who_region.map(region_label).unique()
                                         if r.lower() == region.lower()), region)
    else:
        raise HTTPException(400, "Give system_code, country or region")
    try:
        hist, f = rollup(perf, fc, system, country_t, target, level, key)
    except KeyError:
        raise HTTPException(404, "No forecast for that health region, country or WHO region")
    fc = f.reset_index()
    fc["horizon"] = fc.date_id - int(date.date_id.max())
    fc = fc.assign(latest_actual=float(hist.iloc[-1]))
    m = _csv(dataset, "forecast_backtest_metrics.csv")
    acc = m[m.target == target][["horizon", "mae_model", "mae_naive", "improvement_pct"]]
    return {"target": target, "level": level, "key": key, "latest_actual": round(float(hist.iloc[-1]), 2),
            "forecast": _json(fc[["horizon", "date_id", "forecast", "lo80", "hi80"]]),
            "backtest_accuracy": _json(acc)}


@app.get("/efficiency", tags=["models"], dependencies=[Depends(auth)])
def efficiency(dataset: str = DS):
    """DEA efficiency score (1 = frontier), WHO region, benchmark peers and potential input saving per country."""
    e = _csv(dataset, "country_efficiency.csv")
    ct = load(_paths(dataset)[0])[0]
    e = e.merge(ct[["iso3", "who_region"]], on="iso3")
    e["region"] = e.who_region.map(region_label)
    return _json(e.sort_values("dea_efficiency")[["country_name", "iso3", "region", "income_group", "dea_efficiency",
                                                   "spend_saving_per_person_usd", "peers"]])


@app.get("/scenario", tags=["models"], dependencies=[Depends(auth)])
def scenario(dataset: str = DS, country: Optional[str] = Query(None, description="ISO3; omit for all"),
             los_cut: float = Query(C.LOS_CUT_DAYS, ge=0, le=3),
             readmit_target: Optional[float] = Query(None, ge=0, le=50, description="Default: best quarter of countries"),
             occupancy: float = Query(C.GENERAL_OCCUPANCY, gt=0.3, le=1),
             co2_kg_per_bed_day: float = Query(C.CO2_KG_PER_BED_DAY, ge=0),
             waste_kg_per_bed_day: float = Query(C.WASTE_KG_PER_BED_DAY, ge=0)):
    """Capacity and environmental what-if: bed-days and beds freed, carbon and waste avoided."""
    d, o = _paths(dataset)
    sc, rt = ins.Insights(d, o).scenario(los_cut, readmit_target, occupancy, co2_kg_per_bed_day,
                                         C.CO2_KG_PER_ICU_BED_DAY, waste_kg_per_bed_day)
    if country:
        sc = sc[sc.iso3 == country.upper()]
    cols = ["country_name", "iso3", "region", "bed_days", "co2_t", "waste_t", "bed_days_freed", "beds_equiv",
            "co2_avoided_t", "waste_avoided_t", "avg_length_of_stay_days", "readmission_30d_pct"]
    return {"assumptions": {"los_cut_days": los_cut, "readmit_target_pct": round(rt, 2), "occupancy": occupancy,
                            "co2_kg_per_bed_day": co2_kg_per_bed_day, "waste_kg_per_bed_day": waste_kg_per_bed_day},
            "totals": {k: round(float(sc[k].sum()), 1) for k in cols[3:10]},
            "countries": _json(sc[cols])}


@app.get("/procurement", tags=["models"], dependencies=[Depends(auth)])
def procurement(dataset: str = DS, country: Optional[str] = Query(None, description="ISO3 filter")):
    """Backtest of 'last year + 10%' vs forecast-led ordering per health region (consumable units)."""
    d, _ = _paths(dataset)
    ct = load(d)[0]
    p = _csv(dataset, "procurement_backtest.csv").merge(ct[["country_id", "iso3"]])
    if country:
        p = p[p.iso3 == country.upper()]
    return _json(p.drop(columns=["system_id", "country_id"]))
