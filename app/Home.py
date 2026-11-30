import pandas as pd
import plotly.express as px
import streamlit as st

from common import setup, footer, report, method_box, stamp, REGION_ORDER

setup("Executive findings")
rep = report()
ds = rep["dataset"]

st.markdown(
    "**The problem:** serve more patients, keep essential supplies available, and cut avoidable waste. "
    f"This board view covers **{ds['countries']} countries** and **{ds['health_regions']} health regions**, "
    f"**{ds['period']}**, grouped by WHO region. Every number below says how it was measured.")

st.success(f"**Headline recommendation for the board.** {rep['recommendation']}")

USERS = {"Capacity": "🏥", "Procurement · Sustainability": "📦🌱"}
for i, f in enumerate(rep["findings"], 1):
    with st.container(border=True):
        st.markdown(f"#### {i}. {f['area']}")
        st.markdown(f"**{f['headline']}.**")
        st.caption(f"For: {USERS.get(f['end_user'], '')} {f['end_user']} decisions")
        c1, c2 = st.columns([3, 2])
        with c1:
            for line in f["detail"]:
                st.markdown(f"- {line}")
        with c2:
            br = pd.DataFrame({"region": list(f["by_region"]), "value": list(f["by_region"].values())})
            br["region"] = pd.Categorical(br.region, [r for r in REGION_ORDER if r in set(br.region)] +
                                          [r for r in br.region if r not in REGION_ORDER])
            br = br.sort_values("region")
            fig = px.bar(br, x="value", y="region", orientation="h", height=300, text="value",
                         labels={"value": f["by_region_label"], "region": ""}, color_discrete_sequence=["#0F766E"])
            fig.update_traces(textposition="outside", textangle=0, cliponaxis=False)
            fig.update_layout(margin=dict(l=0, r=30, t=10), yaxis=dict(autorange="reversed"))
            st.plotly_chart(stamp(fig, "by WHO region", y=-0.38, bottom=110), width="stretch", key=f"f{i}")
        method_box(rep, [f["id"]])

st.info("Next: **Detailed analysis** (capacity, supply availability, wastage and procurement, environmental impact), "
        "**Actionable insights** and **Method notes** in the sidebar. Upload your own data under **Upload data**.")
footer()
