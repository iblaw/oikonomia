import io
import zipfile

import streamlit as st

from common import setup, footer, ROOT
from healthcap import datasets
from healthcap.data import FILES, REQUIRED

setup("Upload data")
st.markdown(
    "Upload a new dataset in the **same five-table layout** and HealthCap will check it, retrain every model "
    "(strain, forecasts, efficiency, procurement) and rewrite all findings, regional views, method notes and "
    "recommendations for it. Periods are detected from the data, so new years or quarters work without code changes.")

with st.expander("What the files must contain"):
    for k, f in FILES.items():
        st.markdown(f"**{f}**: " + ", ".join(f"`{c}`" for c in REQUIRED[k]))
    st.markdown("At least 12 quarters, 2 staff-survey years and 5 countries. Full details: `DATA_DICTIONARY.md`.")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for f in FILES.values():
            z.write(ROOT / "data" / f, f)
    st.download_button("Download the current dataset as a template (.zip)", buf.getvalue(), "healthcap_template.zip")

with st.form("upload"):
    files = st.file_uploader("Five CSV files, or one .zip containing them", type=["csv", "zip"], accept_multiple_files=True)
    name = st.text_input("Dataset name", "My health dataset")
    synthetic = st.checkbox("This is synthetic (simulated) data", value=True,
                            help="Sets the label printed under every chart and finding.")
    go = st.form_submit_button("Check and analyse", type="primary")

if go:
    if not files:
        st.error("Choose the files to upload first.")
    else:
        log = st.status("Analysing your dataset...", expanded=True)
        try:
            m, summary = datasets.create({f.name: f.getvalue() for f in files}, name=name, synthetic=synthetic,
                                         log=lambda msg: log.write(msg))
            log.update(label="Done", state="complete")
            st.session_state["dataset"] = m["id"]
            st.session_state.pop("focus_name", None)
            st.cache_data.clear()
            st.success(f"**{name}** is ready and now selected in the sidebar. Open **Executive findings** to see its results.")
            for w in m.get("warnings", []):
                st.warning(w)
        except ValueError as e:
            log.update(label="The files did not pass the checks", state="error")
            errs = e.args[0] if e.args and isinstance(e.args[0], list) else [str(e)]
            for err in errs:
                st.error(err)

st.subheader("Datasets on this server")
for d in datasets.list_datasets():
    c1, c2 = st.columns([4, 1])
    c1.markdown(f"**{d['name']}** · `{d['id']}` · {d['label']}")
    if d["id"] != "default" and c2.button("Delete", key=f"del-{d['id']}"):
        datasets.delete(d["id"])
        if st.session_state.get("dataset") == d["id"]:
            st.session_state["dataset"] = "default"
        st.cache_data.clear()
        st.rerun()
st.caption("On the free Streamlit Cloud tier, uploaded datasets last until the app restarts. "
           "Run the app or the API on your own server to keep them.")
footer()
