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
