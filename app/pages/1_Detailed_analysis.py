import pandas as pd
import plotly.express as px
import streamlit as st

from common import setup, footer, data, report, method_box, stamp, phase_bands, LABELS, REGION_ORDER
from healthcap import config as C

setup("Detailed analysis")
country, date, system, perf, wf, cq, cy = data()
rep = report()
P = rep["dataset"]["periods"]
B, K, L = P["baseline_year"], P["peak_year"], P["latest_year"]
R = rep["regional"]
st.markdown("Every view is grouped by **WHO region** first; pick a region to drill down to its countries. "
            "Region values are the simple mean (or sum, for volumes) of their countries; a country is the "
            "population-weighted mean of its health regions.")


def order(df):
    present = [r for r in REGION_ORDER if r in set(df.region)] + sorted(set(df.region) - set(REGION_ORDER))
    df = df.copy()
    df["region"] = pd.Categorical(df.region, present, ordered=True)
    return df.sort_values("region")


def pretty(c):
    names = {"region": "Region", "country_name": "Country", "beds_per_1000": "Beds per 1,000",
             "strain_score": "Strain score (0-100)", "regions_under_strain": "Health regions under strain",
             "available_forecast_pct": "Fully supplied, forecast-led (%)", "available_naive_pct": "Fully supplied, last year +10% (%)",
             "shortfall_forecast_pct_of_use": "Shortfall, forecast-led (% of use)", "consumables_next_year_m": "Consumables next 4 qtrs (M units)",
             "over_order_naive_pct": "Over-ordered, last year +10% (%)", "over_order_forecast_pct": "Over-ordered, forecast-led (%)",
             "units_over_ordered_avoided_m": "Over-ordering avoided (M units)", "dea_efficiency": "DEA efficiency",
             "spend_saving_per_person_usd": "Potential input saving ($/person)", "bed_days": "Bed-days, next 4 qtrs",
             "co2_t": "tCO2e, next 4 qtrs", "waste_t": "Waste (t), next 4 qtrs", "bed_days_freed": "Bed-days freed",
             "beds_equiv": "Equivalent beds", "co2_avoided_t": "tCO2e avoided", "waste_avoided_t": "Waste avoided (t)"}
    if c in names:
        return names[c]
    for k, v in {"icu_": "ICU occupancy % ", "ed_4hr_": "ED 4-hour % ", "wait_": "Elective wait (wks) "}.items():
        if c.startswith(k):
            return v + c[len(k):]
    return c


def drill(by_country, cols, key, fmt=None):
    regions = ["All regions"] + [r for r in REGION_ORDER if r in set(by_country.region)]
    pick = st.selectbox("Drill down to a region", regions, key=key)
    t = by_country if pick == "All regions" else by_country[by_country.region == pick]
    t = t[["region", "country_name"] + cols].rename(columns=fmt or {}).rename(columns=pretty)
    st.dataframe(t.round(2), hide_index=True, width="stretch")


tabs = st.tabs(["🏥 Capacity", "📦 Supply availability", "♻️ Wastage and procurement", "🌱 Environmental impact"])

# ------------------------------------------------------------------ capacity
with tabs[0]:
    cap_r, cap_c = order(pd.DataFrame(R["capacity"]["by_region"])), pd.DataFrame(R["capacity"]["by_country"])
    c = st.columns(3)
    c[0].metric("Health regions under strain", f"{int(cap_r.regions_under_strain.sum())} of {int(cap_r.regions.sum())}")
    c[1].metric(f"Mean elective wait {L}", f"{cap_c[f'wait_{L}'].mean():.1f} wks", f"{cap_c[f'wait_{L}'].mean() - cap_c[f'wait_{B}'].mean():+.1f} vs {B}", delta_color="inverse")
    c[2].metric(f"Mean ED 4-hour {L}", f"{cap_c[f'ed_4hr_{L}'].mean():.1f}%", f"{cap_c[f'ed_4hr_{L}'].mean() - cap_c[f'ed_4hr_{B}'].mean():+.1f} pts vs {B}")

    st.markdown(f"**Elective waits by region: {B} (before), {K} (peak), {L} (latest)**")
    w = cap_r.melt(id_vars="region", value_vars=[f"wait_{B}", f"wait_{K}", f"wait_{L}"], var_name="year", value_name="weeks")
    w["year"] = w.year.str[-4:]
    fig = px.bar(w, x="region", y="weeks", color="year", barmode="group", text_auto=".1f",
                 color_discrete_sequence=["#94A3B8", "#C2410C", "#0F766E"], labels={"weeks": "Median elective wait (weeks)", "region": ""})
    st.plotly_chart(stamp(fig, "mean of countries per region"), width="stretch")

    c1, c2 = st.columns(2)
    q = cq.groupby(["region", "year_quarter"]).ed_4hr_pct.mean().reset_index()
    fig = px.line(q, x="year_quarter", y="ed_4hr_pct", color="region", labels={"ed_4hr_pct": LABELS["ed_4hr_pct"], "year_quarter": ""})
    c1.markdown("**ED 4-hour performance by quarter**")
    c1.plotly_chart(stamp(phase_bands(fig, date)), width="stretch")
    fig = px.bar(cap_r, x="region", y="share_under_strain_pct", text_auto=".0f",
                 labels={"share_under_strain_pct": "Health regions 'under strain' (%)", "region": ""}, color_discrete_sequence=["#C2410C"])
    c2.markdown(f"**Share of health regions under strain, {L}**")
    c2.plotly_chart(stamp(fig, "strain score + K-means"), width="stretch")
    drill(cap_c, ["beds_per_1000", f"icu_{B}", f"icu_{L}", f"ed_4hr_{B}", f"ed_4hr_{L}", f"wait_{B}", f"wait_{K}", f"wait_{L}", "strain_score", "regions_under_strain"], "cap")
    method_box(rep, ["shock", "backlog"])

# ------------------------------------------------------------------ supply availability
with tabs[1]:
    sup_r, sup_c = order(pd.DataFrame(R["supply"]["by_region"])), pd.DataFrame(R["supply"]["by_country"])
    st.markdown(f"Supplies are **modelled from bed activity** ({C.CONSUMABLE_UNITS_PER_BED_DAY} consumable units per bed-day, "
                f"an illustrative basket). *Availability* = share of health regions whose order covered actual use in the {L} backtest.")
    c = st.columns(3)
    c[0].metric("Consumables needed next 4 quarters", f"{sup_r.consumables_next_year_m.sum():,.0f}M units")
    c[1].metric("Availability, forecast-led", f"{100 * (sup_r.available_forecast_pct * sup_r.health_regions).sum() / sup_r.health_regions.sum() / 100:.1f}%")
    c[2].metric("Availability, last year + 10%", f"{100 * (sup_r.available_naive_pct * sup_r.health_regions).sum() / sup_r.health_regions.sum() / 100:.1f}%")
    st.caption("Trade-off: the rule of thumb almost never runs short because it over-buys by about a tenth; forecast-led "
               "ordering runs short in a few regions by a tiny share of use while cutting over-ordering sharply (next tab).")
    c1, c2 = st.columns(2)
    a = sup_r.melt(id_vars="region", value_vars=["available_naive_pct", "available_forecast_pct"], var_name="rule", value_name="pct")
    a["rule"] = a.rule.map({"available_naive_pct": "Last year + 10%", "available_forecast_pct": "Forecast-led"})
    fig = px.bar(a, x="region", y="pct", color="rule", barmode="group", text_auto=".0f", range_y=[0, 105],
                 color_discrete_map={"Last year + 10%": "#94A3B8", "Forecast-led": "#0F766E"},
                 labels={"pct": "Health regions fully supplied (%)", "region": ""})
    c1.markdown(f"**Supply availability by region, {L} backtest**")
    c1.plotly_chart(stamp(fig), width="stretch")
    fig = px.bar(sup_r, x="region", y="consumables_next_year_m", text_auto=",.0f", color_discrete_sequence=["#0F766E"],
                 labels={"consumables_next_year_m": "Consumable units, next 4 quarters (millions)", "region": ""})
    c2.markdown("**Forecast consumable demand, next 4 quarters**")
    c2.plotly_chart(stamp(fig, "forecast bed-days × units per bed-day"), width="stretch")
    drill(sup_c, ["available_forecast_pct", "available_naive_pct", "shortfall_forecast_pct_of_use", "consumables_next_year_m"], "sup")
    method_box(rep, ["supplies"])

# ------------------------------------------------------------------ wastage and procurement
with tabs[2]:
    wr, wc = order(pd.DataFrame(R["waste"]["by_region"])), pd.DataFrame(R["waste"]["by_country"])
    st.markdown("**Over-ordering** = stock bought above actual use, which risks expiry. **Efficiency** (DEA) = how close a "
                "country is to peers that achieve the same results with fewer inputs (1.0 = on the frontier).")
    c = st.columns(3)
    c[0].metric("Units of over-ordering avoided", f"{wr.units_over_ordered_avoided_m.sum():,.0f}M", f"in the {L} backtest", delta_color="off")
    c[1].metric("Lowest mean efficiency", f"{wr.loc[wr.dea_efficiency.idxmin(), 'region']}", f"{wr.dea_efficiency.min():.2f}", delta_color="off")
    c[2].metric("Mean potential input saving", f"${wc.spend_saving_per_person_usd.mean():,.0f}/person", delta_color="off")
    c1, c2 = st.columns(2)
    o = wr.melt(id_vars="region", value_vars=["over_order_naive_pct", "over_order_forecast_pct"], var_name="rule", value_name="pct")
    o["rule"] = o.rule.map({"over_order_naive_pct": "Last year + 10%", "over_order_forecast_pct": "Forecast-led"})
    fig = px.bar(o, x="region", y="pct", color="rule", barmode="group", text_auto=".1f",
                 color_discrete_map={"Last year + 10%": "#94A3B8", "Forecast-led": "#0F766E"},
                 labels={"pct": "Over-ordered (% of actual use)", "region": ""})
    c1.markdown("**Over-ordering by region and ordering rule**")
    c1.plotly_chart(stamp(fig), width="stretch")
    fig = px.bar(wr, x="region", y="dea_efficiency", text_auto=".2f", range_y=[0, 1.05], color_discrete_sequence=["#0F766E"],
                 labels={"dea_efficiency": "Mean DEA efficiency (1 = frontier)", "region": ""})
    c2.markdown(f"**Resource efficiency by region, {L - 1}–{L}**")
    c2.plotly_chart(stamp(fig, "simple mean of country scores"), width="stretch")
    drill(wc, ["over_order_naive_pct", "over_order_forecast_pct", "units_over_ordered_avoided_m", "dea_efficiency", "spend_saving_per_person_usd"], "waste")
    method_box(rep, ["supplies", "resources"])

# ------------------------------------------------------------------ environmental impact
with tabs[3]:
    st.markdown("Carbon and waste per bed-day come from published studies and can be changed here.")
    c = st.columns(3)
    los = c[0].slider("Cut length of stay by (days)", 0.0, 2.0, float(C.LOS_CUT_DAYS), 0.1)
    co2 = c[1].number_input("kgCO₂e per inpatient bed-day", value=C.CO2_KG_PER_BED_DAY)
    wst = c[2].number_input("kg waste per bed-day", value=C.WASTE_KG_PER_BED_DAY)
    from common import scenario
    sc, rt = scenario(los_cut=los, co2=co2, waste=wst)
    er = order(sc.groupby("region")[["bed_days", "co2_t", "waste_t", "bed_days_freed", "beds_equiv", "co2_avoided_t", "waste_avoided_t"]].sum().reset_index())
    c = st.columns(4)
    c[0].metric("Annual footprint", f"{er.co2_t.sum() / 1e6:,.1f}M tCO₂e")
    c[1].metric("Bed-days freed a year", f"{er.bed_days_freed.sum() / 1e6:,.1f}M", f"≈{er.beds_equiv.sum():,.0f} beds", delta_color="off")
    c[2].metric("Carbon avoided*", f"{er.co2_avoided_t.sum() / 1e6:,.2f}M tCO₂e")
    c[3].metric("Waste avoided*", f"{er.waste_avoided_t.sum() / 1e3:,.0f}k t")
    st.caption(f"Scenario: stays −{los} days and 30-day readmissions down to {rt:.1f}% (best quarter of countries). "
               "*If freed capacity is not refilled; if refilled, more patients are treated with no new building.")
    c1, c2 = st.columns(2)
    e = er.melt(id_vars="region", value_vars=["co2_t", "co2_avoided_t"], var_name="m", value_name="t")
    e["m"] = e.m.map({"co2_t": "Footprint, next 4 quarters", "co2_avoided_t": "Avoidable in scenario"})
    e["kt"] = e.t / 1e3
    fig = px.bar(e, x="region", y="kt", color="m", barmode="group", text_auto=",.0f",
                 color_discrete_map={"Footprint, next 4 quarters": "#94A3B8", "Avoidable in scenario": "#0F766E"},
                 labels={"kt": "Thousand tCO₂e", "region": "", "m": ""})
    c1.markdown("**Carbon footprint and avoidable carbon by region**")
    c1.plotly_chart(stamp(fig), width="stretch")
    fig = px.bar(er, x="region", y="beds_equiv", text_auto=",.0f", color_discrete_sequence=["#0F766E"],
                 labels={"beds_equiv": "Beds' worth of capacity freed", "region": ""})
    c2.markdown("**Capacity freed by region (equivalent beds)**")
    c2.plotly_chart(stamp(fig), width="stretch")
    drill(sc, ["bed_days", "co2_t", "waste_t", "bed_days_freed", "beds_equiv", "co2_avoided_t", "waste_avoided_t"], "env")
    method_box(rep, ["supplies"])
footer()
