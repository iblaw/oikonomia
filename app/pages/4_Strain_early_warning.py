import numpy as np
import pandas as pd
import plotly.express as px
import streamlit as st

from common import setup, footer, data, output, report, stamp, LABELS, REGION_ORDER
from healthcap.data import region_label

setup("Capacity strain early warning")
country, date, system, perf, wf, cq, cy = data()
s = output("region_strain_latest.csv").copy()
s["region"] = s.who_region.map(region_label)
P = report()["dataset"]["periods"]
L, B = P["latest_year"], P["baseline_year"]
hist = output("region_strain_history.csv")

st.markdown("The **strain score** (0-100) combines five signals for each **health region** in the latest year: ICU occupancy, "
            "ED 4-hour performance (reversed), elective wait, staff vacancy rate and burnout, each as a z-score. "
            "K-means groups health regions into **Resilient**, **Stretched** and **Under strain**. "
            "Results are summarised by **WHO region**, then by country.")

regions = [r for r in REGION_ORDER if r in set(s.region)] + sorted(set(s.region) - set(REGION_ORDER))
pick = st.multiselect("WHO regions", regions, default=regions)
s = s[s.region.isin(pick)]
if s.empty:
    st.warning("Pick at least one WHO region.")
    st.stop()

# ---------------------------------------------------------------- by WHO region
st.subheader(f"By WHO region, {L}")
cs = s.groupby(["region", "country_name", "iso3"]).apply(
    lambda g: np.average(g.strain_score, weights=g.population_thousands), include_groups=False
).rename("strain_score").reset_index()
reg = s.groupby("region").apply(lambda g: pd.Series({
    "countries": g.country_name.nunique(), "health_regions": len(g),
    "under_strain": int((g.strain_group == "Under strain").sum()),
    "people_under_strain_m": g[g.strain_group == "Under strain"].population_thousands.sum() / 1e3,
    "main_driver_under_strain": LABELS.get(g[g.strain_group == "Under strain"].main_driver.mode().iat[0], "")
    if (g.strain_group == "Under strain").any() else "none under strain"}), include_groups=False).reset_index()
reg["share_under_strain_pct"] = 100 * reg.under_strain / reg.health_regions
reg["mean_country_score"] = reg.region.map(cs.groupby("region").strain_score.mean())
reg["region"] = pd.Categorical(reg.region, regions, ordered=True)
reg = reg.sort_values("region")
c1, c2 = st.columns(2)
fig = px.bar(reg, x="region", y="share_under_strain_pct", text_auto=".0f", color_discrete_sequence=["#C2410C"],
             labels={"share_under_strain_pct": "Health regions under strain (%)", "region": ""})
c1.plotly_chart(stamp(fig, "share of health regions"), width="stretch")
fig = px.bar(reg, x="region", y="mean_country_score", text_auto=".0f", range_y=[0, 100], color_discrete_sequence=["#0F766E"],
             labels={"mean_country_score": "Mean country strain score (0-100)", "region": ""})
c2.plotly_chart(stamp(fig, "simple mean of countries"), width="stretch")
st.dataframe(reg.rename(columns={"region": "WHO region", "countries": "Countries", "health_regions": "Health regions",
                                 "under_strain": "Under strain", "share_under_strain_pct": "Under strain (%)",
                                 "people_under_strain_m": "People in strained health regions (M)",
                                 "mean_country_score": "Mean country score",
                                 "main_driver_under_strain": "Most common driver where strained"}).round(1),
             hide_index=True, width="stretch")

# ---------------------------------------------------------------- by country
st.subheader("By country")
cs = cs.sort_values("strain_score")
fig = px.bar(cs, x="strain_score", y="country_name", orientation="h", color="region", height=max(300, 22 * len(cs)),
             category_orders={"region": regions},
             labels={"strain_score": "Strain score (population-weighted, 0-100)", "country_name": "", "region": "WHO region"})
fig.update_layout(margin=dict(t=10))
st.plotly_chart(stamp(fig), width="stretch")

c = st.columns(3)
for i, gname in enumerate(["Under strain", "Stretched", "Resilient"]):
    g = s[s.strain_group == gname]
    c[i].metric(gname, f"{len(g)} health regions", f"{g.population_thousands.sum()/1e3:,.0f}M people", delta_color="off")

prof = s.groupby("strain_group")[["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks",
                                  "vacancy_rate_pct", "burnout_index"]].mean().round(1)
st.markdown(f"**What each group looks like ({L} means)**")
st.dataframe(prof.rename(columns=LABELS), width="stretch")

st.subheader("Health-region watch-list")
ctry = st.selectbox("Country", ["All in the selected WHO regions"] + sorted(s.country_name.unique()), index=0)
t = s if ctry.startswith("All") else s[s.country_name == ctry]
show = t.sort_values("strain_score", ascending=False)[
    ["region", "system_code", "country_name", "strain_score", "strain_group", "main_driver", "icu_occupancy_pct",
     "ed_4hr_pct", "elective_wait_weeks", "vacancy_rate_pct", "burnout_index"]]
show["main_driver"] = show.main_driver.map(LABELS)
st.dataframe(show.round(1).rename(columns=LABELS | {"system_code": "Health region", "strain_score": "Strain score",
                                                   "strain_group": "Group", "main_driver": "Main driver"}),
             width="stretch", hide_index=True)

st.subheader("Strain over time vs the pre-shock baseline")
h = hist.merge(system[["system_id", "country_id"]]).merge(country[["country_id", "country_name", "who_region"]])
h["region"] = h.who_region.map(region_label)
h = h[h.region.isin(pick)]
level = st.radio("Show", ["WHO regions", "Countries"], horizontal=True)
if level == "WHO regions":
    hc = h.groupby(["region", "country_name", "year"]).strain_vs_baseline.mean().reset_index()
    hh = hc.groupby(["region", "year"]).strain_vs_baseline.mean().reset_index()
    fig = px.line(hh, x="year", y="strain_vs_baseline", color="region", markers=True, category_orders={"region": regions},
                  labels={"strain_vs_baseline": f"Strain index (0 = average up to {B})", "region": "", "year": ""})
else:
    hh = h.groupby(["country_name", "year"]).strain_vs_baseline.mean().reset_index()
    focus = st.session_state.get("focus_name")
    default = [c for c in [focus] + list(cs.sort_values("strain_score").country_name[:2]) if c in set(hh.country_name)]
    picks = st.multiselect("Compare", sorted(hh.country_name.unique()), default=default)
    fig = px.line(hh[hh.country_name.isin(picks)], x="year", y="strain_vs_baseline", color="country_name", markers=True,
                  labels={"strain_vs_baseline": f"Strain index (0 = average up to {B})", "country_name": "", "year": ""})
st.plotly_chart(stamp(fig), width="stretch")
footer()
