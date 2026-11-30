"""Capacity strain index and early-warning flags.

Strain index = mean of z-scores (across all regions in the period) of:
ICU occupancy, ED 4-hour performance (reversed), elective wait,
vacancy rate and burnout. Rescaled 0-100 (100 = most strained region).
Regions are grouped with K-means (k=3) on the same z-scores.
"""
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans

STRAIN_VARS = {"icu_occupancy_pct": 1, "ed_4hr_pct": -1, "elective_wait_weeks": 1,
               "vacancy_rate_pct": 1, "burnout_index": 1}
GROUPS = ["Resilient", "Stretched", "Under strain"]


def region_year_table(perf, wf, year):
    p = perf[perf.year == year].groupby("system_id")[
        ["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks", "beds_per_1000"]].mean()
    yrs = wf.survey_year[wf.survey_year <= year]
    sy = yrs.max() if len(yrs) else wf.survey_year.min()  # latest survey at or before the year
    w = wf[wf.survey_year == sy].set_index("system_id")[["vacancy_rate_pct", "burnout_index"]]
    return p.join(w)


def score(table, ref=None):
    """z-score each driver against a reference table (defaults to itself)."""
    ref = table if ref is None else ref
    z = pd.DataFrame({c: s * (table[c] - ref[c].mean()) / ref[c].std() for c, s in STRAIN_VARS.items()})
    idx = z.mean(axis=1)
    return z, idx


def strain(perf, wf, system, country, year):
    t = region_year_table(perf, wf, year)
    z, idx = score(t)
    t["strain_index"] = idx
    t["strain_score"] = 100 * (idx - idx.min()) / (idx.max() - idx.min())
    km = KMeans(n_clusters=3, n_init=20, random_state=42).fit(z)
    order = pd.Series(idx.values).groupby(km.labels_).mean().sort_values().index
    t["strain_group"] = pd.Series(km.labels_, index=t.index).map(dict(zip(order, GROUPS)))
    # main driver = the z-score contributing most
    t["main_driver"] = z.idxmax(axis=1)
    t = t.join(system.set_index("system_id")[["system_code", "system_name", "country_id", "population_thousands"]])
    return t.reset_index().merge(country, on="country_id")


def strain_history(perf, wf, base_years=(2018, 2019)):
    """Strain index per region-year, all z-scored against the baseline years."""
    base = pd.concat([region_year_table(perf, wf, y) for y in base_years])
    out = []
    for y in sorted(perf.year.unique()):
        t = region_year_table(perf, wf, y)
        _, idx = score(t, base)
        out.append(pd.DataFrame({"system_id": t.index, "year": y, "strain_vs_baseline": idx.values}))
    return pd.concat(out)
