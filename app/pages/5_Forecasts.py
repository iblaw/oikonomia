import pandas as pd
import plotly.graph_objects as go
import streamlit as st

from common import setup, footer, data, output, stamp, LABELS
from healthcap import config as C

setup("Four-quarter forecasts")
country, date, system, perf, wf, cq, cy = data()
fc = output("forecast_next.csv")
bt = output("forecast_backtest.csv")
met = output("forecast_backtest_metrics.csv")

st.markdown("One **global gradient-boosting model** per indicator and horizon is trained across every health region in the dataset. "
            "It predicts the change over the next 1-4 quarters from recent levels, trends, the gap to the pre-shock baseline, "
            "spending and the latest staff survey. Shaded band = 80% interval from backtest errors.")

from healthcap.data import region_label
from healthcap.forecast import rollup
from common import REGION_ORDER

sm = system.merge(country)
sm["region"] = sm.who_region.map(region_label)
regions = [r for r in REGION_ORDER if r in set(sm.region)] + sorted(set(sm.region) - set(REGION_ORDER))
c1, c2, c3, c4 = st.columns(4)
target = c1.selectbox("Indicator", C.TARGETS, format_func=LABELS.get)
focus = st.session_state.get("focus_name")
focus_region = sm[sm.country_name == focus].region.iat[0] if focus in set(sm.country_name) else regions[0]
region = c2.selectbox("WHO region", regions, index=regions.index(focus_region))
in_reg = sm[sm.region == region]
ctries = sorted(in_reg.country_name.unique())
ctry = c3.selectbox("Country", ["Whole WHO region"] + ctries,
                    index=(ctries.index(focus) + 1) if focus in ctries else 0)
if ctry.startswith("Whole"):
    level, key, title = "who_region", region, f"{region} (simple mean of {len(ctries)} countries)"
    c4.selectbox("Health region", ["—"], disabled=True)
else:
    regs = in_reg[in_reg.country_name == ctry]
    reg = c4.selectbox("Health region", ["Whole country (population-weighted)"] + regs.system_code.tolist())
    if reg.startswith("Whole"):
        level, key, title = "country", regs.iso3.iat[0], ctry
    else:
        level, key, title = "health_region", reg, f"{reg}, {ctry}"

labels = dict(zip(date.date_id, date.year_quarter))
last = date.date_id.max()
ly, lq = int(date.loc[date.date_id.idxmax(), "year"]), int(date.loc[date.date_id.idxmax(), "quarter"])
for h in range(1, 5):
    q = lq + h
    labels[last + h] = f"{ly + (q - 1) // 4} Q{(q - 1) % 4 + 1}"
hist, f = rollup(perf, fc, system, country, target, level, key)
st.markdown(f"**{LABELS[target]}: {title}**")

x_hist = [labels[i] for i in hist.index]
x_f = [labels[hist.index.max()]] + [labels[i] for i in f.index]
last = hist.iloc[-1]
fig = go.Figure()
fig.add_trace(go.Scatter(x=x_hist, y=hist.values, name="Actual", line=dict(color="#334155")))
fig.add_trace(go.Scatter(x=x_f + x_f[::-1], y=[last] + list(f.hi80) + (list(f.lo80) + [last])[::-1],
                         fill="toself", fillcolor="rgba(15,118,110,0.15)", line=dict(width=0),
                         mode="lines", name="80% interval"))
fig.add_trace(go.Scatter(x=x_f, y=[last] + list(f.forecast), name="Forecast",
                         line=dict(color="#0F766E", dash="dash")))
fig.update_xaxes(categoryorder="array", categoryarray=x_hist + x_f[1:])
fig.update_layout(yaxis_title=LABELS[target], height=450, legend=dict(orientation="h"))
st.plotly_chart(stamp(fig), width="stretch")

st.subheader("Next-year outlook by WHO region")
rows = []
for r in regions:
    hh, ff = rollup(perf, fc, system, country, target, "who_region", r)
    lid = int(date.date_id.max())
    rows.append({"WHO region": r, f"Now ({labels[lid]})": hh.iloc[-1], f"In 4 quarters ({labels[lid + 4]})": ff.forecast.iloc[-1],
                 "Change": ff.forecast.iloc[-1] - hh.iloc[-1], "80% range": f"{ff.lo80.iloc[-1]:.1f} to {ff.hi80.iloc[-1]:.1f}"})
st.dataframe(pd.DataFrame(rows).round(1), hide_index=True, width="stretch")


st.subheader(f"How accurate is it? Backtest on {ly}")
st.markdown(f"Trained only on data up to {ly - 1} Q4, then asked to forecast each quarter of {ly} for every region. "
            "Compared with a naive 'no change' forecast.")
m = met.copy()
m["target"] = m.target.map(LABELS)
st.dataframe(m.rename(columns={"mae_model": "MAE model", "mae_naive": "MAE naive",
                               "improvement_pct": "Error reduction %", "resid_sd": "Error SD"}).round(2),
             width="stretch", hide_index=True)
bt2 = bt.merge(sm[["system_id", "region"]])
bt2["err_m"], bt2["err_n"] = (bt2.actual - bt2.forecast).abs(), (bt2.actual - bt2.naive).abs()
acc = bt2.groupby(["region", "target"])[["err_m", "err_n"]].mean().reset_index()
acc["Error reduction %"] = 100 * (1 - acc.err_m / acc.err_n)
st.markdown("**Accuracy by WHO region** (health-region errors, averaged over 1-4 quarters ahead)")
st.dataframe(acc.pivot(index="region", columns="target", values="Error reduction %").rename(columns=LABELS).round(0),
             width="stretch")
avg = met.groupby("target").improvement_pct.mean()
st.success(" · ".join(f"{LABELS[k]}: **{v:.0f}%** lower error than naive" for k, v in avg.items()))
footer()
