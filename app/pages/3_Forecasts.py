import pandas as pd
import plotly.graph_objects as go
import streamlit as st

from common import setup, footer, data, output, LABELS
from healthcap import config as C

setup("Four-quarter forecasts")
country, date, system, perf, wf, cq, cy = data()
fc = output("forecast_2025.csv")
bt = output("forecast_backtest.csv")
met = output("forecast_backtest_metrics.csv")

st.markdown("One **global gradient-boosting model** per indicator and horizon is trained across all 212 regions. "
            "It predicts the change over the next 1-4 quarters from recent levels, trends, the gap to 2019, "
            "spending and the latest staff survey. Shaded band = 80% interval from backtest errors.")

c1, c2, c3 = st.columns(3)
target = c1.selectbox("Indicator", C.TARGETS, format_func=LABELS.get)
ctry = c2.selectbox("Country", sorted(system.merge(country).country_name.unique()),
                    index=sorted(country.country_name).index("United Kingdom"))
regs = system.merge(country)[lambda d: d.country_name == ctry]
reg = c3.selectbox("Region", ["Country (population-weighted)"] + regs.system_code.tolist())

labels = dict(zip(date.date_id, date.year_quarter))
for i in range(29, 33):
    labels[i] = f"2025 Q{i-28}"
if reg.startswith("Country"):
    ids = regs.system_id
    w = regs.set_index("system_id").population_thousands
    hist = perf[perf.system_id.isin(ids)].groupby("date_id").apply(
        lambda g: (g[target] * w[g.system_id].values).sum() / w[g.system_id].sum(), include_groups=False)
    f = fc[(fc.target == target) & fc.system_id.isin(ids)].copy()
    f["w"] = f.system_id.map(w)
    f = f.groupby("date_id").apply(lambda g: pd.Series({k: (g[k] * g.w).sum() / g.w.sum()
                                                         for k in ["forecast", "lo80", "hi80"]}), include_groups=False)
else:
    sid = regs[regs.system_code == reg].system_id.iloc[0]
    hist = perf[perf.system_id == sid].set_index("date_id")[target]
    f = fc[(fc.target == target) & (fc.system_id == sid)].set_index("date_id")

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
st.plotly_chart(fig, width="stretch")

st.subheader("How accurate is it? Backtest on 2024")
st.markdown("Trained only on data up to 2023 Q4, then asked to forecast each quarter of 2024 for every region. "
            "Compared with a naive 'no change' forecast.")
m = met.copy()
m["target"] = m.target.map(LABELS)
st.dataframe(m.rename(columns={"mae_model": "MAE model", "mae_naive": "MAE naive",
                               "improvement_pct": "Error reduction %", "resid_sd": "Error SD"}).round(2),
             width="stretch", hide_index=True)
avg = met.groupby("target").improvement_pct.mean()
st.success(" · ".join(f"{LABELS[k]}: **{v:.0f}%** lower error than naive" for k, v in avg.items()))
footer()
