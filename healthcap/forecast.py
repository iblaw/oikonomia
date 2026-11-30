"""Direct multi-horizon forecasting, one global model per target and horizon.

A single model is trained across every region (a "global" model), so adding
regions or countries adds training data rather than new models. For each
target and horizon h, the model predicts the change y[t+h] - y[t] from
features known at quarter t. The naive baseline is "no change" (y[t]).
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor

from .config import TARGETS, HORIZONS

LAG_SOURCES = TARGETS + ["beds_per_1000", "respiratory_illness_pct", "avg_length_of_stay_days",
                         "readmission_30d_pct", "excess_mortality_per_100k"]
STATIC = ["health_spend_per_capita_usd", "income_code", "model_code"]
WF = ["doctors_per_1000", "nurses_per_1000", "vacancy_rate_pct", "burnout_index"]


def build_features(perf, wf, baseline_year=2019):
    df = perf.sort_values(["system_id", "date_id"]).copy()
    df["income_code"] = df.income_group.map({"Low income": 0, "Lower middle income": 1,
                                             "Upper middle income": 2, "High income": 3})
    df["model_code"] = df.healthcare_model.astype("category").cat.codes
    g = df.groupby("system_id")
    feats = []
    for c in LAG_SOURCES:
        df[f"{c}_l0"] = df[c]
        df[f"{c}_d1"] = df[c] - g[c].shift(1)
        df[f"{c}_d4"] = df[c] - g[c].shift(4)
        feats += [f"{c}_l0", f"{c}_d1", f"{c}_d4"]
    for c in TARGETS:  # gap to own baseline-year level: how far there is to recover
        base = df[df.year == baseline_year].groupby("system_id")[c].mean()
        df[f"{c}_gap19"] = df[c] - df.system_id.map(base)
        feats.append(f"{c}_gap19")
    # latest workforce survey available at quarter t (fieldwork in Q4, so known from Q4 on)
    w = wf[["system_id", "date_id"] + WF].sort_values("date_id")
    df = pd.merge_asof(df.sort_values("date_id"), w.rename(columns={"date_id": "wf_date"}),
                       left_on="date_id", right_on="wf_date", by="system_id", direction="backward")
    df = df.sort_values(["system_id", "date_id"]).reset_index(drop=True)
    feats += STATIC + WF + ["date_id"]
    return df, feats


def make_xy(df, feats, target, h):
    d = df.copy()
    d["y_future"] = d.groupby("system_id")[target].shift(-h)
    d["origin"] = d.date_id
    return d, d[feats], d["y_future"] - d[target]


def fit(df, feats, train_until, target, h):
    d, X, y = make_xy(df, feats, target, h)
    m = (d.origin + h <= train_until) & y.notna() & d.date_id.ge(d.date_id.min() + 4)
    model = HistGradientBoostingRegressor(max_iter=300, learning_rate=0.05, max_depth=4,
                                          l2_regularization=1.0, random_state=42)
    model.fit(X[m], y[m])
    return model


def backtest(df, feats, origin=24):
    """Train on data up to the origin quarter, forecast the next 4 quarters, score against actuals."""
    rows, preds = [], []
    for t in TARGETS:
        for h in HORIZONS:
            model = fit(df, feats, origin, t, h)
            d, X, y = make_xy(df, feats, t, h)
            m = d.origin.eq(origin) & y.notna()
            yhat = d.loc[m, t] + model.predict(X[m])
            actual = d.loc[m, "y_future"]
            naive = d.loc[m, t]
            mae_m, mae_n = np.mean(np.abs(yhat - actual)), np.mean(np.abs(naive - actual))
            resid = (actual - yhat)
            rows.append({"target": t, "horizon": h, "mae_model": mae_m, "mae_naive": mae_n,
                         "improvement_pct": 100 * (1 - mae_m / mae_n), "resid_sd": resid.std()})
            preds.append(pd.DataFrame({"system_id": d.loc[m, "system_id"], "target": t, "horizon": h,
                                       "date_id": origin + h, "forecast": yhat, "actual": actual,
                                       "naive": naive}))
    return pd.DataFrame(rows), pd.concat(preds)


def forecast_ahead(df, feats, resid_sd):
    """Refit on all data and forecast 4 quarters beyond the last quarter, with 80% intervals."""
    last = df.date_id.max()
    out = []
    for t in TARGETS:
        for h in HORIZONS:
            model = fit(df, feats, last, t, h)
            d, X, _ = make_xy(df, feats, t, h)
            m = d.origin.eq(last)
            yhat = d.loc[m, t] + model.predict(X[m])
            sd = resid_sd.get((t, h), 0)
            out.append(pd.DataFrame({"system_id": d.loc[m, "system_id"].values, "target": t, "horizon": h,
                                     "date_id": last + h, "forecast": yhat.values,
                                     "lo80": yhat.values - 1.2816 * sd, "hi80": yhat.values + 1.2816 * sd}))
    return pd.concat(out)


def rollup(perf, fc, system, country, target, level, key):
    """History and forecast for one health region, country or WHO region.

    level: "health_region" (key = system_code), "country" (key = iso3) or "who_region" (key = region label).
    Same aggregation rule as everywhere else: a country is the population-weighted mean of its health
    regions; a WHO region is the simple mean of its countries.
    Returns (history Series indexed by date_id, forecast DataFrame indexed by date_id with forecast/lo80/hi80).
    """
    from .data import region_label
    sm = system.merge(country[["country_id", "iso3", "who_region"]], on="country_id")
    sm["region"] = sm.who_region.map(region_label)
    if level == "health_region":
        ids = sm[sm.system_code == key]
    elif level == "country":
        ids = sm[sm.iso3 == key]
    else:
        ids = sm[sm.region == key]
    if ids.empty:
        raise KeyError(key)
    h = perf[perf.system_id.isin(ids.system_id)][["system_id", "date_id", target]].merge(ids[["system_id", "iso3", "population_thousands"]])
    f = fc[(fc.target == target) & fc.system_id.isin(ids.system_id)].merge(ids[["system_id", "iso3", "population_thousands"]])
    cols = ["forecast", "lo80", "hi80"]

    def wavg(df, vals, by):
        w = df.population_thousands
        return df.assign(**{v: df[v] * w for v in vals}).groupby(by)[vals + ["population_thousands"]].sum().pipe(
            lambda g: g[vals].div(g.population_thousands, axis=0))
    hc = wavg(h, [target], ["iso3", "date_id"])
    fcn = wavg(f, cols, ["iso3", "date_id"])
    hist = hc.groupby("date_id")[target].mean()
    out = fcn.groupby("date_id")[cols].mean()
    return hist, out
