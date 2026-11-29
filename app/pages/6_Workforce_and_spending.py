import numpy as np
import plotly.express as px
import streamlit as st
from scipy import stats

from common import setup, footer, data, LABELS

setup("Workforce, spending and disease trends")
country, date, system, perf, wf, cq, cy = data()

st.subheader("Burnout peaked in 2022")
b = cy.groupby("survey_year")[["burnout_index", "vacancy_rate_pct"]].mean().reset_index()
st.plotly_chart(px.line(b, x="survey_year", y="burnout_index", markers=True,
                        labels={"burnout_index": LABELS["burnout_index"], "survey_year": ""}), width="stretch")

st.subheader("Vacancies and burnout move together")
r = stats.pearsonr(wf.vacancy_rate_pct, wf.burnout_index)[0]
fig = px.scatter(wf, x="vacancy_rate_pct", y="burnout_index", color="survey_year", opacity=0.5,
                 trendline="ols", trendline_scope="overall",
                 labels={"vacancy_rate_pct": LABELS["vacancy_rate_pct"], "burnout_index": LABELS["burnout_index"]})
st.plotly_chart(fig, width="stretch")
st.caption(f"Pearson r = {r:.2f} across {len(wf):,} region-years. Association, not cause.")

st.subheader("United Kingdom vs EU and other high-income countries")
c1, c2 = st.columns(2)
v = cy[cy.group != "Other"].groupby(["survey_year", "group"]).vacancy_rate_pct.mean().reset_index()
c1.plotly_chart(px.line(v, x="survey_year", y="vacancy_rate_pct", color="group", markers=True,
                        labels={"vacancy_rate_pct": LABELS["vacancy_rate_pct"], "survey_year": ""},
                        title="Vacancy rate"), width="stretch")
hi = cy[cy.income_group == "High income"].assign(g=lambda d: np.where(d.iso3 == "GBR", "UK", "Other high income"))
hb = hi.groupby(["survey_year", "g"]).burnout_index.mean().reset_index()
c2.plotly_chart(px.line(hb, x="survey_year", y="burnout_index", color="g", markers=True,
                        labels={"burnout_index": LABELS["burnout_index"], "survey_year": "", "g": ""},
                        title="Burnout"), width="stretch")
s = cq[cq.group != "Other"].groupby(["year", "group"]).health_spend_per_capita_usd.mean().reset_index()
st.plotly_chart(px.bar(s, x="year", y="health_spend_per_capita_usd", color="group", barmode="group",
                       labels={"health_spend_per_capita_usd": LABELS["health_spend_per_capita_usd"], "year": ""},
                       title="Health spending per person"), width="stretch")

st.subheader("Long-running disease trends")
m = st.selectbox("Measure", ["cardiovascular_prevalence_pct", "diabetes_prevalence_pct"],
                 format_func=lambda x: x.replace("_", " ").replace("pct", "(%)").capitalize())
t = cq.groupby(["who_region", "year"])[m].mean().reset_index()
st.plotly_chart(px.line(t, x="year", y=m, color="who_region", markers=True), width="stretch")
ci = cq[cq.income_group.isin(["High income", "Low income"])].groupby(["income_group", "year"]) \
    .cancer_incidence_per_100k.mean().reset_index()
ci["index_2018"] = ci.groupby("income_group").cancer_incidence_per_100k.transform(lambda s: 100 * s / s.iloc[0])
st.plotly_chart(px.line(ci, x="year", y="index_2018", color="income_group", markers=True,
                        labels={"index_2018": "Recorded cancer incidence (2018 = 100)"}), width="stretch")
st.caption("'Recorded' incidence depends on diagnostic and registry capacity. A falling recorded rate in "
           "low-income countries is more likely missed diagnoses than less cancer.")
footer()
