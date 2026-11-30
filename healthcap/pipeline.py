"""End-to-end pipeline for one dataset: validate, model, and write outputs.

Every period is worked out from the data (see data.periods), so a new dataset in
the same schema runs without code changes.
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd

from .data import load, country_quarter, country_year_wf, periods, validate
from . import strain, efficiency, forecast, supply, config as C


def procurement_backtest(perf, system, metrics, bt, origin):
    """Score 'last year + 10%' against forecast-led ordering over the 4 quarters after origin."""
    pop = system.set_index("system_id").population_thousands
    q_prev = range(origin - 3, origin + 1)   # the year before the test year
    q_test = range(origin + 1, origin + 5)   # the test year
    yr = perf.groupby(["system_id", "year"]).beds_per_1000.mean().unstack()
    train_years = sorted(perf[perf.date_id <= origin].year.unique())
    if len(train_years) >= 2:
        ch = yr[train_years[-1]] / yr[train_years[-2]] - 1
        bed_trend, bed_sd = ch.mean(), ch.std()
    else:
        bed_trend, bed_sd = 0.0, 0.02
    beds_now = perf[perf.date_id.isin(q_prev)].groupby("system_id").beds_per_1000.mean() * (1 + bed_trend)
    icu_bt = bt[bt.target == "icu_occupancy_pct"].pivot(index="system_id", columns="horizon", values="forecast")
    icu_sd = metrics[metrics.target == "icu_occupancy_pct"].set_index("horizon").resid_sd
    u = C.CONSUMABLE_UNITS_PER_BED_DAY
    rows = []
    for sid in system.system_id:
        hist = perf[perf.system_id == sid].set_index("date_id")
        if not set(q_prev).union(q_test).issubset(hist.index) or sid not in icu_bt.index:
            continue

        def use(b, icu, sid=sid):
            return sum(supply.bed_days(b, pop[sid], icu)[1:])
        last_year = sum(use(hist.loc[q, "beds_per_1000"], hist.loc[q, "icu_occupancy_pct"]) for q in q_prev)
        actual = sum(use(hist.loc[q, "beds_per_1000"], hist.loc[q, "icu_occupancy_pct"]) for q in q_test)
        fcast = sum(use(beds_now[sid], icu_bt.loc[sid, h]) for h in C.HORIZONS)
        # ICU error treated as fully correlated across the 4 quarters (conservative),
        # plus the year-on-year spread in bed stock
        icu_bd_per_pp = beds_now[sid] * pop[sid] * supply.ICU_SHARE_OF_BEDS * C.DAYS_PER_QUARTER / 100
        sd_bd = np.sqrt(sum(icu_bd_per_pp * icu_sd[h] for h in C.HORIZONS) ** 2 + (bed_sd * fcast) ** 2)
        r = supply.procurement(last_year * u, fcast * u, sd_bd * u, actual * u)
        r.update(system_id=sid, actual_bed_days=actual, forecast_bed_days=fcast)
        rows.append(r)
    return pd.DataFrame(rows).merge(system[["system_id", "system_code", "country_id"]], on="system_id")


def run(data_dir, out_dir, log=print):
    data_dir, out_dir = Path(data_dir), Path(out_dir)
    errors, warnings = validate(data_dir)
    if errors:
        raise ValueError("; ".join(errors))
    out_dir.mkdir(parents=True, exist_ok=True)
    country, date, system, perf, wf = load(data_dir)
    P = periods(date, perf)
    log(f"Periods: baseline {P['baseline_year']}, peak {P['peak_year']}, latest {P['latest_year']}")
    cq, cy = country_quarter(perf, country), country_year_wf(wf, country)
    cq.to_csv(out_dir / "country_quarter.csv", index=False)
    cy.to_csv(out_dir / "country_year_workforce.csv", index=False)

    log("Scoring strain")
    s = strain.strain(perf, wf, system, country, P["latest_year"])
    s.to_csv(out_dir / "region_strain_latest.csv", index=False)
    base_years = list(range(P["first_year"], P["baseline_year"] + 1))
    strain.strain_history(perf, wf, base_years).to_csv(out_dir / "region_strain_history.csv", index=False)

    log("Scoring efficiency (DEA)")
    eff_years = [P["latest_year"] - 1, P["latest_year"]]
    efficiency.efficiency(cq, cy, years=eff_years).to_csv(out_dir / "country_efficiency.csv", index=False)

    log("Training and backtesting forecasts")
    df, feats = forecast.build_features(perf, wf, P["baseline_year"])
    origin = P["last_date_id"] - 4
    metrics, bt = forecast.backtest(df, feats, origin=origin)
    metrics.to_csv(out_dir / "forecast_backtest_metrics.csv", index=False)
    bt.to_csv(out_dir / "forecast_backtest.csv", index=False)
    sd = {(r.target, r.horizon): r.resid_sd for r in metrics.itertuples()}
    forecast.forecast_ahead(df, feats, sd).to_csv(out_dir / "forecast_next.csv", index=False)

    log("Backtesting procurement")
    proc = procurement_backtest(perf, system, metrics, bt, origin)
    proc.to_csv(out_dir / "procurement_backtest.csv", index=False)

    tot = proc[["naive_excess", "forecast_excess", "naive_shortfall", "forecast_shortfall", "actual_use"]].sum()
    summary = {
        "periods": P,
        "test_year": P["latest_year"],
        "forecast_mae_improvement_pct": metrics.groupby("target").improvement_pct.mean().round(1).to_dict(),
        "procurement_excess_cut_pct": float(100 * (1 - tot.forecast_excess / tot.naive_excess)) if tot.naive_excess else 0.0,
        "regions_stockout_naive": int((proc.naive_shortfall > 0).sum()),
        "regions_stockout_forecast": int((proc.forecast_shortfall > 0).sum()),
        "regions_tested": int(len(proc)),
        "naive_excess_pct_of_use": float(100 * tot.naive_excess / tot.actual_use),
        "forecast_excess_pct_of_use": float(100 * tot.forecast_excess / tot.actual_use),
        "forecast_shortfall_pct_of_use": float(100 * tot.forecast_shortfall / tot.actual_use),
        "strain_groups": s.strain_group.value_counts().to_dict(),
        "warnings": warnings,
    }
    (out_dir / "summary.json").write_text(json.dumps(summary, indent=2, default=str))
    log("Done")
    return summary
