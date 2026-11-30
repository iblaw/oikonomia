import streamlit as st

from common import setup, footer, report

setup("Actionable insights")
rep = report()
st.markdown(f"Recommendations framed for this scenario, focused on **{rep['focus']['name']}** "
            f"(compared with {rep['focus']['comparison']}). Each says who acts, the evidence, and what the data cannot show.")
st.success(f"**Headline recommendation.** {rep['recommendation']}")

who = st.multiselect("Show recommendations for", ["Capacity", "Procurement", "Sustainability"],
                     default=["Capacity", "Procurement", "Sustainability"])
for i, a in enumerate(rep["actions"], 1):
    if not any(w in a["who"] for w in who):
        continue
    with st.container(border=True):
        st.markdown(f"#### {i}. {a['action']}")
        st.caption(f"Decision owner: {a['who']}")
        st.markdown(f"**Evidence:** {a['evidence']}")
        st.warning(f"**Caveat:** {a['caveat']}")

st.subheader("One recommendation per WHO region")
st.markdown("Each region gets its own priority, chosen from its data: relieve strain where at least a quarter of health "
            "regions are under strain, otherwise clear the backlog where less than 70% of the rise in waits has been reversed, "
            "otherwise hold the recovery and cut waste.")
ra = rep["regional_actions"]
for tab, a in zip(st.tabs([a["region"] for a in ra]), ra):
    with tab:
        c = st.columns(4)
        c[0].metric("Under strain", f"{a['share_under_strain_pct']:.0f}%", f"of {a['health_regions']} health regions", delta_color="off")
        c[1].metric("Backlog rise reversed", f"{a['backlog_reversed_pct']:.0f}%", f"{a['countries_recovered']} of {a['countries']} countries recovered", delta_color="off")
        c[2].metric("Over-ordering", f"{a['over_order_forecast_pct']:.1f}%", f"from {a['over_order_naive_pct']:.1f}% (rule of thumb)", delta_color="off")
        c[3].metric("Beds freed (scenario)", f"{a['beds_freed']:,.0f}", "equivalent beds a year", delta_color="off")
        for i, line in enumerate(a["actions"], 1):
            st.markdown(f"{i}. {line}")
        st.warning(f"**Caveat:** {a['caveat']}")

st.subheader("What the data cannot show")
for c in rep["caveats"]:
    st.markdown(f"- {c}")
footer()
