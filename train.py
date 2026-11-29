"""Run the full pipeline: load data, score strain and efficiency, backtest and
fit the forecasting models, plan supplies, and write everything to outputs/.

Usage:  python train.py            (uses ./data)
        HEALTHCAP_DATA=/path python train.py
"""
import json
import numpy as np
import pandas as pd

from healthcap.data import load, country_quarter, country_year_wf, ROOT
from healthcap import strain, efficiency, forecast, supply, config as C

OUT = ROOT / "outputs"
OUT.mkdir(exist_ok=True)


def main():
    country, date, system, perf, wf = load()
    cq, cy = country_quarter(perf, country), country_year_wf(wf, country)
    cq.to_csv(OUT / "country_quarter.csv", index=False)
    cy.to_csv(OUT / "country_year_workforce.csv", index=False)

    # 1. strain
    s = strain.strain(perf, wf, system, country, 2024)
    s.to_csv(OUT / "region_strain_2024.csv", index=False)
    strain.strain_history(perf, wf).to_csv(OUT / "region_strain_history.csv", index=False)

    # 2. efficiency
    e = efficiency.efficiency(cq, cy)
    e.to_csv(OUT / "country_efficiency.csv", index=False)

    # 3. forecasting: backtest on 2024, then forecast 2025
    df, feats = forecast.build_features(perf, wf)
    metrics, bt = forecast.backtest(df, feats, origin=24)
    metrics.to_csv(OUT / "forecast_backtest_metrics.csv", index=False)
    bt.to_csv(OUT / "forecast_backtest.csv", index=False)
    sd = {(r.target, r.horizon): r.resid_sd for r in metrics.itertuples()}
    fc = forecast.forecast_ahead(df, feats, sd)
    fc.to_csv(OUT / "forecast_2025.csv", index=False)

    # 4. procurement backtest for 2024 (ICU occupancy drives the variable part of demand)
    pop = system.set_index("system_id").population_thousands
    # bed stock: mean of the last 4 quarters (single quarters are noisy), trended by the
    # average year-on-year change in beds per 1,000 across regions in the training years
    b = perf.groupby(["system_id", "year"]).beds_per_1000.mean().unstack()
    bed_trend = (b[2023] / b[2022] - 1).mean()
    bed_sd = (b[2023] / b[2022] - 1).std()
    beds_now = perf[perf.date_id.between(21, 24)].groupby("system_id").beds_per_1000.mean() * (1 + bed_trend)
    rows = []
    icu_bt = bt[bt.target == "icu_occupancy_pct"].pivot(index="system_id", columns="horizon", values="forecast")
    icu_sd = metrics[metrics.target == "icu_occupancy_pct"].set_index("horizon").resid_sd
    for sid in system.system_id:
        hist = perf[perf.system_id == sid].set_index("date_id")
        use = lambda b, icu: sum(supply.bed_days(b, pop[sid], icu)[1:])  # noqa: E731
        last_year = sum(use(hist.loc[q, "beds_per_1000"], hist.loc[q, "icu_occupancy_pct"]) for q in range(21, 25))
        actual = sum(use(hist.loc[q, "beds_per_1000"], hist.loc[q, "icu_occupancy_pct"]) for q in range(25, 29))
        fcast = sum(use(beds_now[sid], icu_bt.loc[sid, h]) for h in C.HORIZONS)
        # error in bed-days from ICU occupancy error (pp), treated as fully correlated across the
        # 4 quarters (conservative), plus the year-on-year spread in bed stock
        icu_bd_per_pp = beds_now[sid] * pop[sid] * supply.ICU_SHARE_OF_BEDS * C.DAYS_PER_QUARTER / 100
        sd_bd = np.sqrt(sum(icu_bd_per_pp * icu_sd[h] for h in C.HORIZONS) ** 2 + (bed_sd * fcast) ** 2)
        u = C.CONSUMABLE_UNITS_PER_BED_DAY
        r = supply.procurement(last_year * u, fcast * u, sd_bd * u, actual * u)
        r.update(system_id=sid, actual_bed_days=actual)
        rows.append(r)
    proc = pd.DataFrame(rows).merge(system[["system_id", "system_code", "country_id"]], on="system_id")
    proc.to_csv(OUT / "procurement_backtest_2024.csv", index=False)

    summary = {
        "forecast_mae_improvement_pct": metrics.groupby("target").improvement_pct.mean().round(1).to_dict(),
        "procurement_units_naive_excess": float(proc.naive_excess.sum()),
        "procurement_units_forecast_excess": float(proc.forecast_excess.sum()),
        "procurement_excess_cut_pct": float(100 * (1 - proc.forecast_excess.sum() / proc.naive_excess.sum())),
        "regions_stockout_naive": int((proc.naive_shortfall > 0).sum()),
        "regions_stockout_forecast": int((proc.forecast_shortfall > 0).sum()),
        "naive_excess_pct_of_use": float(100 * proc.naive_excess.sum() / proc.actual_use.sum()),
        "forecast_excess_pct_of_use": float(100 * proc.forecast_excess.sum() / proc.actual_use.sum()),
        "forecast_shortfall_pct_of_use": float(100 * proc.forecast_shortfall.sum() / proc.actual_use.sum()),
        "strain_groups": s.strain_group.value_counts().to_dict(),
    }
    (OUT / "summary.json").write_text(json.dumps(summary, indent=2))
    print(metrics.round(3).to_string())
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
