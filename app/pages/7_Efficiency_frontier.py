import pandas as pd
import plotly.express as px
import streamlit as st

from common import setup, footer, output, data, report, stamp, REGION_ORDER
from healthcap.data import region_label

setup("Resource-efficiency frontier (DEA)")
country = data()[0]
P = report()["dataset"]["periods"]
e = output("country_efficiency.csv").merge(country[["country_name", "who_region"]], on="country_name")
e["region"] = e.who_region.map(region_label)
regions = [r for r in REGION_ORDER if r in set(e.region)] + sorted(set(e.region) - set(REGION_ORDER))
st.markdown(f"**Data Envelopment Analysis** compares each country with the best mix of its peers "
            f"({P['latest_year'] - 1}–{P['latest_year']}). A score of 1.0 means it is on the frontier; 0.8 means peers "
            "achieve the same ED performance, waits and readmissions with **20% less spending, staff and beds**. "
            "Inputs: spend per person, doctors, nurses, beds. Outputs: ED 4-hour %, 1/elective wait, 100 − readmission %.")

c1, c2 = st.columns(2)
pick = c1.multiselect("WHO regions", regions, default=regions)
inc = c2.multiselect("Income groups", e.income_group.unique().tolist(), default=e.income_group.unique().tolist())
d = e[e.region.isin(pick) & e.income_group.isin(inc)]
if d.empty:
    st.warning("Nothing matches these filters.")
    st.stop()

st.subheader("By WHO region")
reg = d.groupby("region").agg(countries=("country_name", "count"), mean_score=("dea_efficiency", "mean"),
                              lowest=("dea_efficiency", "min"),
                              on_frontier=("dea_efficiency", lambda x: int((x >= 0.999).sum())),
                              mean_input_saving_usd=("spend_saving_per_person_usd", "mean"),
                              mean_spend_usd=("health_spend_per_capita_usd", "mean")).reset_index()
reg["least_efficient"] = reg.region.map(d.loc[d.groupby("region").dea_efficiency.idxmin()].set_index("region").country_name)
reg["region"] = pd.Categorical(reg.region, regions, ordered=True)
reg = reg.sort_values("region")
fig = px.bar(reg, x="region", y="mean_score", text_auto=".2f", range_y=[0, 1.05], color_discrete_sequence=["#0F766E"],
             labels={"mean_score": "Mean efficiency score (1 = frontier)", "region": ""})
st.plotly_chart(stamp(fig, "simple mean of country scores"), width="stretch")
st.dataframe(reg.rename(columns={"region": "WHO region", "countries": "Countries", "mean_score": "Mean score",
                                 "lowest": "Lowest score", "least_efficient": "Least efficient country",
                                 "on_frontier": "Countries on frontier",
                                 "mean_input_saving_usd": "Mean potential input saving ($/person)",
                                 "mean_spend_usd": "Mean spend ($/person)"}).round(2), hide_index=True, width="stretch")
st.caption("Single-country regions are that country's score. Low-income countries often score 1.0 because they use "
           "very few inputs: DEA uses variable returns to scale, so read scores within income groups.")

st.subheader("By country")
colour = st.radio("Colour by", ["WHO region", "Income group"], horizontal=True)
fig = px.scatter(d, x="health_spend_per_capita_usd", y="dea_efficiency",
                 color="region" if colour == "WHO region" else "income_group",
                 category_orders={"region": regions}, text="iso3", log_x=True, height=520,
                 labels={"health_spend_per_capita_usd": "Health spend per person, USD (log)",
                         "dea_efficiency": "Efficiency score (1 = frontier)", "region": "WHO region",
                         "income_group": "Income group"})
fig.update_traces(textposition="top center")
st.plotly_chart(stamp(fig), width="stretch")
t = d.sort_values(["region", "dea_efficiency"])[["region", "country_name", "income_group", "dea_efficiency",
                                                 "health_spend_per_capita_usd", "spend_saving_per_person_usd", "peers"]]
st.dataframe(t.rename(columns={"region": "WHO region", "country_name": "Country", "income_group": "Income group",
                               "dea_efficiency": "Score", "health_spend_per_capita_usd": "Spend/person",
                               "spend_saving_per_person_usd": "Potential input saving/person (USD)",
                               "peers": "Benchmark peers"}).round(2), width="stretch", hide_index=True)
footer()
