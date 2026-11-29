import numpy as np
import pandas as pd
import plotly.express as px
import streamlit as st

from common import setup, footer, data, output
from healthcap import config as C, supply

setup("Capacity and supply planner")
country, date, system, perf, wf, cq, cy = data()
fc = output("forecast_2025.csv")
proc = output("procurement_backtest_2024.csv")
summ = output("summary.json")

st.markdown("The dataset has no supply records, so supplies, waste and carbon are **modelled from bed activity** "
            "using published per-bed-day factors. Every assumption is editable on the left.")

with st.sidebar:
    st.header("Assumptions")
    occ = st.slider("General bed occupancy", 0.70, 0.95, C.GENERAL_OCCUPANCY, 0.01)
    co2 = st.number_input("kgCO₂e per inpatient bed-day", value=C.CO2_KG_PER_BED_DAY)
    co2_icu = st.number_input("kgCO₂e per ICU bed-day", value=C.CO2_KG_PER_ICU_BED_DAY)
    waste = st.number_input("kg waste per bed-day", value=C.WASTE_KG_PER_BED_DAY)
    units = st.number_input("Consumable units per bed-day (illustrative)", value=C.CONSUMABLE_UNITS_PER_BED_DAY)
    st.header("Scenario levers")
    los_cut = st.slider("Cut average length of stay by (days)", 0.0, 2.0, 0.5, 0.1)
    readmit_t = st.slider("Target 30-day readmission rate (%)", 8.0, 16.0, 12.5, 0.1)

sc = system.merge(country)
ctry = st.selectbox("Country", sorted(sc.country_name.unique()),
                    index=sorted(sc.country_name.unique()).index("United Kingdom"))
regs = sc[sc.country_name == ctry]
ids = regs.system_id
pop = regs.set_index("system_id").population_thousands

# 2025 activity from forecasts (ICU occupancy) and the latest bed stock
beds = perf[perf.system_id.isin(ids) & perf.date_id.between(25, 28)].groupby("system_id").beds_per_1000.mean()
icu = fc[(fc.target == "icu_occupancy_pct") & fc.system_id.isin(ids)].groupby("system_id").forecast.mean()
b, gen, icu_bd = supply.bed_days(beds, pop, icu, occupancy=occ)
gen, icu_bd = gen * 4, icu_bd * 4  # four quarters
imp = supply.impact(gen.sum(), icu_bd.sum(), co2, co2_icu, waste, units)
st.subheader(f"{ctry}: forecast 2025 footprint")
c = st.columns(4)
c[0].metric("Hospital beds", f"{b.sum():,.0f}")
c[1].metric("Bed-days", f"{imp['bed_days']/1e6:,.1f}M")
c[2].metric("Carbon", f"{imp['co2_t']/1e3:,.0f}k tCO₂e")
c[3].metric("Clinical & general waste", f"{imp['waste_t']/1e3:,.0f}k t")

st.subheader("Serve more patients without new beds")
p24 = perf[perf.system_id.isin(ids) & (perf.year == 2024)]
los = np.average(p24.avg_length_of_stay_days, weights=p24.population_thousands)
readm = np.average(p24.readmission_30d_pct, weights=p24.population_thousands)
freed, beds_eq = supply.capacity_scenario(imp["bed_days"], los, readm, los_cut, readmit_t)
share = freed / imp["bed_days"]
saved = supply.impact(freed * (1 - icu_bd.sum() / imp["bed_days"]), freed * icu_bd.sum() / imp["bed_days"],
                      co2, co2_icu, waste, units)
c = st.columns(4)
c[0].metric("Bed-days freed per year", f"{freed/1e6:,.2f}M", f"{share:.1%} of activity", delta_color="off")
c[1].metric("Equivalent beds", f"{beds_eq:,.0f}")
c[2].metric("Carbon avoided*", f"{saved['co2_t']/1e3:,.0f}k tCO₂e")
c[3].metric("Waste avoided*", f"{saved['waste_t']/1e3:,.1f}k t")
st.caption(f"Current length of stay {los:.1f} days, readmission {readm:.1f}% (2024). "
           "*If freed capacity is not refilled. If it is refilled, it treats more patients with no new building.")

st.subheader("Smarter procurement: 2024 backtest")
st.markdown(f"Ordering a year of consumables as **last year + {C.NAIVE_BUFFER:.0%}** vs "
            f"**forecast + safety stock at a {C.SERVICE_LEVEL:.0%} service level**, scored against actual 2024 use.")
pc = proc[proc.system_id.isin(ids)]
tot = pc[["naive_excess", "forecast_excess", "naive_shortfall", "forecast_shortfall", "actual_use"]].sum()
c = st.columns(3)
c[0].metric("Over-ordered: rule of thumb", f"{tot.naive_excess/tot.actual_use:.1%} of use")
c[1].metric("Over-ordered: forecast-led", f"{tot.forecast_excess/tot.actual_use:.1%} of use",
            f"{1 - tot.forecast_excess/tot.naive_excess:.0%} less", delta_color="normal")
c[2].metric("Regions with a shortfall", f"{(pc.forecast_shortfall > 0).sum()} of {len(pc)}",
            f"shortfall {tot.forecast_shortfall/tot.actual_use:.2%} of use", delta_color="off")
long = pc.melt(id_vars="system_code", value_vars=["naive_excess", "forecast_excess"], var_name="policy",
               value_name="excess")
long["policy"] = long.policy.map({"naive_excess": "Last year + 10%", "forecast_excess": "Forecast-led"})
long["excess_m_units"] = long.excess / 1e6
st.plotly_chart(px.bar(long, x="system_code", y="excess_m_units", color="policy", barmode="group",
                       labels={"excess_m_units": "Over-ordered units (millions)", "system_code": ""},
                       color_discrete_map={"Last year + 10%": "#94A3B8", "Forecast-led": "#0F766E"}),
                width="stretch")
st.caption(f"All 212 regions: over-ordering falls from {summ['naive_excess_pct_of_use']:.1f}% to "
           f"{summ['forecast_excess_pct_of_use']:.1f}% of use; {summ['regions_stockout_forecast']} regions "
           f"run short, by {summ['forecast_shortfall_pct_of_use']:.2f}% of use in total.")
footer()
