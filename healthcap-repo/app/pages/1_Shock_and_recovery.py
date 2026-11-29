import numpy as np
import pandas as pd
import plotly.express as px
import streamlit as st

from common import setup, footer, data, phase_bands, LABELS, PHASE_COLORS
from healthcap.data import PHASES

setup("Pandemic shock and recovery")
country, date, system, perf, wf, cq, cy = data()

st.subheader("1. ICU occupancy: pre-pandemic vs acute phase")
ph = cq.groupby(["country_name", "pandemic_phase"]).icu_occupancy_pct.mean().unstack()[PHASES]
ph["Change (pts)"] = ph["Acute Pandemic"] - ph["Pre-Pandemic"]
ph = ph.sort_values("Change (pts)")
fig = px.bar(ph.reset_index(), y="country_name", x="Change (pts)", orientation="h", height=700,
             labels={"country_name": ""}, color="Change (pts)", color_continuous_scale="Reds")
st.plotly_chart(fig, width="stretch")
st.caption(f"All-country average rose from {cq[cq.pandemic_phase=='Pre-Pandemic'].icu_occupancy_pct.mean():.1f}% "
           f"to {cq[cq.pandemic_phase=='Acute Pandemic'].icu_occupancy_pct.mean():.1f}%. "
           "Measure: mean of quarterly, population-weighted country values within each phase.")

st.subheader("2. Elective backlog: 2019 vs 2021, and recovery since")
y = cq.groupby(["country_name", "year"]).elective_wait_weeks.mean().unstack()
y["rise_19_21"] = y[2021] - y[2019]
y["recovered_pct"] = 100 * (y[[2020, 2021, 2022, 2023, 2024]].max(axis=1) - y[2024]) / (
    y[[2020, 2021, 2022, 2023, 2024]].max(axis=1) - y[2019])
lo, hi = y.rise_19_21.median() - 3, y.rise_19_21.median() + 3
c = st.columns(3)
c[0].metric("Average wait 2019 → 2021", f"{y[2019].mean():.1f} → {y[2021].mean():.1f} wks")
c[1].metric("Countries with a similar rise", f"{((y.rise_19_21 >= lo) & (y.rise_19_21 <= hi)).sum()} of 32",
            f"within ±3 weeks of the median ({y.rise_19_21.median():.1f})", delta_color="off")
c[2].metric("Fully recovered (≥95% of rise reversed)", f"{(y.recovered_pct >= 95).sum()} countries")
fig = px.scatter(y.reset_index(), x="rise_19_21", y="recovered_pct", text="country_name",
                 labels={"rise_19_21": "Rise in wait 2019→2021 (weeks)",
                         "recovered_pct": "Share of rise reversed by 2024 (%)"})
fig.update_traces(textposition="top center", marker=dict(size=9, color="#0F766E"))
fig.add_hline(y=95, line_dash="dot", annotation_text="Recovered")
st.plotly_chart(fig, width="stretch")

st.markdown("**Who recovered: Sweden, Norway, Denmark, Finland and Germany after 2021**")
n = cq[cq.iso3.isin(["SWE", "NOR", "DNK", "FIN", "DEU", "GBR"]) & (cq.year >= 2021)]
fig = px.line(n, x="year_quarter", y="elective_wait_weeks", color="country_name",
              labels={"elective_wait_weeks": LABELS["elective_wait_weeks"], "year_quarter": "", "country_name": ""})
st.plotly_chart(fig, width="stretch")

st.markdown("**United Kingdom vs EU members, year by year**")
g = cq[cq.group != "Other"].groupby(["year", "group"]).elective_wait_weeks.mean().unstack()
g["UK minus EU"] = g.UK - g.EU
g["UK vs own 2019"] = g.UK - g.loc[2019, "UK"]
st.dataframe(g.round(1), width="stretch")

st.subheader("3. ED 4-hour performance and respiratory illness")
q = cq.groupby(["year_quarter"])[["ed_4hr_pct", "respiratory_illness_pct"]].mean().reset_index()
for m in ["ed_4hr_pct", "respiratory_illness_pct"]:
    fig = px.line(q, x="year_quarter", y=m, markers=True, labels={m: LABELS[m], "year_quarter": ""})
    st.plotly_chart(phase_bands(fig, date), width="stretch")
pre = cq[cq.pandemic_phase == "Pre-Pandemic"].respiratory_illness_pct.mean()
back = q[(q.year_quarter >= "2021 Q4") & (q.respiratory_illness_pct <= pre)].year_quarter.min()
st.caption(f"ED low point: {q.loc[q.ed_4hr_pct.idxmin(), 'year_quarter']} ({q.ed_4hr_pct.min():.1f}%). "
           f"Respiratory illness first back at or below its pre-pandemic mean ({pre:.2f}%) in {back}.")
footer()
