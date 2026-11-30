"""Data loading for the health-system star schema.

Any data source that matches the schema in DATA_DICTIONARY.md can be
dropped into the data folder (or pointed at with HEALTHCAP_DATA) and the
whole pipeline and app run unchanged.

Method: a country's value for a quarter (or survey year) is the
population-weighted mean of its regions. "Overall" figures are the
simple mean across countries, so each country counts once.
"""
import os
from pathlib import Path
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(os.environ.get("HEALTHCAP_DATA", ROOT / "data"))

PERF_COLS = [
    "beds_per_1000", "icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks",
    "excess_mortality_per_100k", "mortality_per_1000", "readmission_30d_pct",
    "avg_length_of_stay_days", "cardiovascular_prevalence_pct",
    "diabetes_prevalence_pct", "cancer_incidence_per_100k",
    "respiratory_illness_pct", "health_spend_per_capita_usd",
]
WF_COLS = ["doctors_per_1000", "nurses_per_1000", "vacancy_rate_pct",
           "burnout_index", "international_recruit_pct"]
PHASES = ["Pre-Pandemic", "Acute Pandemic", "Recovery", "Post-Pandemic"]
FILES = {"country": "country.csv", "date": "date.csv", "system": "health_system.csv",
         "perf": "fact_health_performance.csv", "wf": "workforce.csv"}


def read(name, data_dir=DATA):
    return pd.read_csv(Path(data_dir) / name, encoding="utf-8-sig")


def load(data_dir=DATA):
    t = {k: read(v, data_dir) for k, v in FILES.items()}
    country, date, system, perf, wf = t["country"], t["date"], t["system"], t["perf"], t["wf"]
    pop = system[["system_id", "population_thousands", "area_type", "system_code", "system_name"]]
    perf = perf.merge(pop, on="system_id").merge(date, on="date_id").merge(country, on="country_id")
    wf = wf.merge(pop, on="system_id").merge(country, on="country_id")
    return country, date, system, perf, wf


def wmean(df, keys, cols, w="population_thousands"):
    g = df.assign(_w=df[w])
    num = g[cols].multiply(g["_w"], axis=0).groupby([g[k] for k in keys]).sum()
    den = g.groupby(keys)["_w"].sum()
    return num.div(den, axis=0).reset_index()


def country_quarter(perf, country):
    cq = wmean(perf, ["country_id", "date_id", "year", "year_quarter", "pandemic_phase"], PERF_COLS)
    return cq.merge(country, on="country_id")


def country_year_wf(wf, country):
    return wmean(wf, ["country_id", "survey_year"], WF_COLS).merge(country, on="country_id")


def comparison_group(df, focus="GBR"):
    """Label rows as the focus country, EU member or Other."""
    return np.where(df.iso3 == focus, "UK" if focus == "GBR" else focus,
                    np.where(df.is_eu_member, "EU", "Other"))


# ---------------------------------------------------------------- periods
REGION_LABELS = {"European Region": "Europe", "Region of the Americas": "Americas",
                 "African Region": "Africa", "Western Pacific Region": "Western Pacific",
                 "South-East Asia Region": "South-East Asia",
                 "Eastern Mediterranean Region": "Eastern Mediterranean"}


def region_label(who_region):
    """Short, plain name for a WHO region (unknown values pass through)."""
    return REGION_LABELS.get(who_region, who_region)


def periods(date, perf=None):
    """Work out the comparison periods from the data, so nothing is hardcoded.

    baseline_year : last calendar year whose quarters are all pre-shock (Pre-Pandemic);
                    falls back to the first full year when no phase labels exist
    latest_year   : last year with four quarters
    peak_year     : year after the baseline with the highest mean elective wait (if perf given)
    pre / acute   : the phase labels used for the before / during comparison
    """
    d = date.copy()
    full = d.groupby("year").quarter.nunique()
    full_years = sorted(full[full == 4].index)
    phases = list(dict.fromkeys(d.sort_values("date_id").pandemic_phase)) if "pandemic_phase" in d else []
    pre = phases[0] if phases else None
    acute = next((p for p in phases if "acute" in str(p).lower()), phases[1] if len(phases) > 1 else None)
    if pre:
        pre_years = [y for y in full_years if (d[d.year == y].pandemic_phase == pre).all()]
        baseline = max(pre_years) if pre_years else full_years[0]
    else:
        baseline = full_years[0]
    out = {"baseline_year": int(baseline), "latest_year": int(full_years[-1]),
           "first_year": int(full_years[0]), "last_date_id": int(d.date_id.max()),
           "pre_phase": pre, "acute_phase": acute, "phases": phases,
           "latest_label": d.loc[d.date_id.idxmax(), "year_quarter"]}
    if perf is not None:
        w = perf.groupby("year").elective_wait_weeks.mean()
        after = w[(w.index > baseline) & (w.index.isin(full_years))]
        out["peak_year"] = int(after.idxmax()) if len(after) else int(full_years[-1])
    return out


# ---------------------------------------------------------------- validation
REQUIRED = {
    "country": ["country_id", "iso3", "country_name", "who_region", "income_group", "is_eu_member"],
    "date": ["date_id", "year", "quarter", "year_quarter", "pandemic_phase"],
    "system": ["system_id", "country_id", "system_code", "system_name", "population_thousands"],
    "perf": ["system_id", "country_id", "date_id"] + PERF_COLS,
    "wf": ["system_id", "country_id", "date_id", "survey_year"] + WF_COLS,
}


def validate(data_dir):
    """Check a folder of CSVs against the schema. Returns (errors, warnings)."""
    errors, warnings = [], []
    t = {}
    for k, f in FILES.items():
        p = Path(data_dir) / f
        if not p.exists():
            errors.append(f"Missing file: {f}")
            continue
        try:
            t[k] = read(f, data_dir)
        except Exception as e:  # noqa: BLE001
            errors.append(f"Could not read {f}: {e}")
            continue
        missing = [c for c in REQUIRED[k] if c not in t[k].columns]
        if missing:
            errors.append(f"{f} is missing columns: {', '.join(missing)}")
    if errors:
        return errors, warnings
    nulls = {f: int(t[k][REQUIRED[k]].isna().sum().sum()) for k, f in FILES.items()}
    for f, n in nulls.items():
        if n:
            errors.append(f"{f} has {n} empty values in required columns")
    if not t["perf"].system_id.isin(t["system"].system_id).all():
        errors.append("fact_health_performance.csv has system_id values not in health_system.csv")
    if not t["perf"].date_id.isin(t["date"].date_id).all():
        errors.append("fact_health_performance.csv has date_id values not in date.csv")
    if not t["system"].country_id.isin(t["country"].country_id).all():
        errors.append("health_system.csv has country_id values not in country.csv")
    n_q = t["date"].date_id.nunique()
    if n_q < 12:
        errors.append(f"date.csv has {n_q} quarters; at least 12 are needed to train and test forecasts")
    per = t["perf"].groupby("system_id").date_id.nunique()
    if (per < n_q).any():
        warnings.append(f"{int((per < n_q).sum())} regions are missing some quarters")
    if t["wf"].survey_year.nunique() < 2:
        errors.append("workforce.csv needs at least 2 survey years")
    if t["country"].shape[0] < 5:
        errors.append("At least 5 countries are needed to compare efficiency")
    return errors, warnings
