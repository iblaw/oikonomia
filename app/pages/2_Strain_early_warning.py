import numpy as np
import plotly.express as px
import streamlit as st

from common import setup, footer, data, output, LABELS

setup("Capacity strain early warning")
country, date, system, perf, wf, cq, cy = data()
s = output("region_strain_2024.csv")
hist = output("region_strain_history.csv")

st.markdown("The **strain score** (0-100) combines five signals for each region in 2024: ICU occupancy, "
            "ED 4-hour performance (reversed), elective wait, staff vacancy rate and burnout, each as a z-score. "
            "K-means groups regions into **Resilient**, **Stretched** and **Under strain**.")

cs = s.groupby(["country_name", "iso3"]).apply(
    lambda g: np.average(g.strain_score, weights=g.population_thousands), include_groups=False
).rename("strain_score").reset_index()
cs = cs.sort_values("strain_score")
fig = px.bar(cs, x="strain_score", y="country_name", orientation="h", color="strain_score",
             color_continuous_scale="OrRd", range_color=(0, 100), height=720,
             labels={"strain_score": "Strain score (population-weighted, 0-100)", "country_name": ""})
fig.update_layout(coloraxis_showscale=False, margin=dict(t=10))
st.plotly_chart(fig, width="stretch")

c = st.columns(3)
for i, gname in enumerate(["Under strain", "Stretched", "Resilient"]):
    g = s[s.strain_group == gname]
    c[i].metric(gname, f"{len(g)} regions", f"{g.population_thousands.sum()/1e3:,.0f}M people", delta_color="off")

prof = s.groupby("strain_group")[["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks",
                                  "vacancy_rate_pct", "burnout_index"]].mean().round(1)
st.markdown("**What each group looks like (2024 means)**")
st.dataframe(prof.rename(columns=LABELS), width="stretch")

st.subheader("Region watch-list")
ctry = st.selectbox("Country", ["All"] + sorted(s.country_name.unique()), index=0)
t = s if ctry == "All" else s[s.country_name == ctry]
show = t.sort_values("strain_score", ascending=False)[
    ["system_code", "country_name", "strain_score", "strain_group", "main_driver", "icu_occupancy_pct",
     "ed_4hr_pct", "elective_wait_weeks", "vacancy_rate_pct", "burnout_index"]]
show["main_driver"] = show.main_driver.map(LABELS)
st.dataframe(show.round(1).rename(columns=LABELS), width="stretch", hide_index=True)

st.subheader("Strain over time vs the 2018-19 baseline")
h = hist.merge(system[["system_id", "country_id"]]).merge(country[["country_id", "country_name"]])
h = h.groupby(["country_name", "year"]).strain_vs_2019.mean().reset_index()
picks = st.multiselect("Compare", sorted(h.country_name.unique()), default=["United Kingdom", "Germany", "Sweden"])
fig = px.line(h[h.country_name.isin(picks)], x="year", y="strain_vs_2019", color="country_name", markers=True,
              labels={"strain_vs_2019": "Strain index (0 = 2018-19 average)", "country_name": "", "year": ""})
st.plotly_chart(fig, width="stretch")
footer()
