import pandas as pd
import plotly.express as px
import streamlit as st

from common import setup, footer, data, output, ensure_outputs, phase_bands, ACCENT, LABELS

setup("HealthCap: capacity, supplies and waste")
ensure_outputs()
country, date, system, perf, wf, cq, cy = data()
summ = output("summary.json")
rec = output("country_efficiency.csv")

st.markdown(
    "**How did 212 health-system regions in 32 countries absorb the pandemic, who recovered, and how can "
    "providers serve more patients with fewer supplies and less waste?** "
    "HealthCap combines an early-warning strain score, 4-quarter forecasts, a resource-efficiency "
    "frontier and a supply planner in one tool (SDG 12: responsible consumption and production).")

q = cq.groupby("year_quarter")[["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks"]].mean()
y19 = cq[cq.year == 2019][["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks"]].mean()
c = st.columns(4)
c[0].metric("Peak ICU occupancy", f"{q.icu_occupancy_pct.max():.1f}%",
            f"{q.icu_occupancy_pct.max() - y19.icu_occupancy_pct:+.1f} pts vs 2019", delta_color="inverse")
c[1].metric("ED 4-hour, 2024 Q4", f"{q.ed_4hr_pct.iloc[-1]:.1f}%",
            f"{q.ed_4hr_pct.iloc[-1] - y19.ed_4hr_pct:+.1f} pts vs 2019")
c[2].metric("Elective wait, 2024 Q4", f"{q.elective_wait_weeks.iloc[-1]:.1f} wks",
            f"{q.elective_wait_weeks.iloc[-1] - y19.elective_wait_weeks:+.1f} vs 2019", delta_color="inverse")
c[3].metric("Over-ordering cut by forecasting", f"{summ['procurement_excess_cut_pct']:.0f}%",
            f"{summ['naive_excess_pct_of_use']:.1f}% → {summ['forecast_excess_pct_of_use']:.1f}% of use")

metric = st.selectbox("Indicator", ["elective_wait_weeks", "ed_4hr_pct", "icu_occupancy_pct",
                                    "respiratory_illness_pct"], format_func=LABELS.get)
picks = st.multiselect("Countries", sorted(cq.country_name.unique()),
                       default=["United Kingdom", "Germany", "Sweden", "France"])
d = cq[cq.country_name.isin(picks)]
avg = cq.groupby("year_quarter", as_index=False)[metric].mean().assign(country_name="All-country average")
fig = px.line(pd.concat([d, avg]), x="year_quarter", y=metric,
              color="country_name", labels={metric: LABELS[metric], "year_quarter": "", "country_name": ""})
fig.update_traces(selector=dict(name="All-country average"), line=dict(dash="dash", color="black"))
st.plotly_chart(phase_bands(fig, date), width="stretch")

st.subheader("Headline findings")
st.markdown(f"""
- **ED performance hit bottom after the acute phase**: lowest in **{q.ed_4hr_pct.idxmin()} ({q.ed_4hr_pct.min():.1f}%)**, and no country is back to its 2019 level.
- **Sweden, Norway, Denmark, Finland and Germany were back within half a week of their 2019 waits between 2022 Q3 and 2023 Q2; the UK was not**: UK elective waits were still **{cq[(cq.iso3=='GBR')&(cq.year==2024)].elective_wait_weeks.mean():.1f} weeks** in 2024 against **{cq[(cq.iso3=='GBR')&(cq.year==2019)].elective_wait_weeks.mean():.1f}** in 2019.
- **Every UK region falls in the 'under strain' group**, driven by vacancies and waits (see *Strain early warning*).
- **Forecast-led ordering** cut over-procurement from **{summ['naive_excess_pct_of_use']:.1f}%** to **{summ['forecast_excess_pct_of_use']:.1f}%** of actual use in the 2024 backtest, with stock-outs in {summ['regions_stockout_forecast']} of 212 regions.
""")
st.info("Use the pages in the sidebar: Shock & recovery, Strain early warning, Forecasts, "
        "Capacity & supply planner, Efficiency frontier, Workforce, Method.")
footer()
