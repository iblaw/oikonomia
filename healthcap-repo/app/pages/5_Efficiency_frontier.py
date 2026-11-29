import plotly.express as px
import streamlit as st

from common import setup, footer, output

setup("Resource-efficiency frontier (DEA)")
e = output("country_efficiency.csv")
st.markdown("**Data Envelopment Analysis** compares each country with the best mix of its peers (2023-24). "
            "A score of 1.0 means it is on the frontier; 0.8 means peers achieve the same ED performance, "
            "waits and readmissions with **20% less spending, staff and beds**. "
            "Inputs: spend per person, doctors, nurses, beds. Outputs: ED 4-hour %, 1/elective wait, "
            "100 − readmission %.")
inc = st.multiselect("Income groups", e.income_group.unique().tolist(), default=e.income_group.unique().tolist())
d = e[e.income_group.isin(inc)]
fig = px.scatter(d, x="health_spend_per_capita_usd", y="dea_efficiency", color="income_group",
                 text="iso3", log_x=True, height=520,
                 labels={"health_spend_per_capita_usd": "Health spend per person, USD (log)",
                         "dea_efficiency": "Efficiency score (1 = frontier)"})
fig.update_traces(textposition="top center")
st.plotly_chart(fig, width="stretch")
t = d.sort_values("dea_efficiency")[["country_name", "dea_efficiency", "health_spend_per_capita_usd",
                                     "spend_saving_per_person_usd", "peers"]]
st.dataframe(t.rename(columns={"dea_efficiency": "Score", "health_spend_per_capita_usd": "Spend/person",
                               "spend_saving_per_person_usd": "Potential input saving/person (USD)",
                               "peers": "Benchmark peers"}).round(2),
             width="stretch", hide_index=True)
st.caption("Low-income countries often score 1.0 because they use very few inputs: DEA uses variable returns to "
           "scale, so a country is compared with peers of similar size of inputs. Read scores within income groups.")
footer()
