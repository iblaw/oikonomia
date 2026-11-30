import json
import sys
from pathlib import Path

import pandas as pd
import streamlit as st

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from healthcap.data import load, comparison_group, region_label  # noqa: E402
from healthcap import config as C, datasets, insights as ins  # noqa: E402
from healthcap.pipeline import run  # noqa: E402

ACCENT = "#0F766E"
GREY = "#94A3B8"
PHASE_COLORS = {"Pre-Pandemic": "#E2E8F0", "Acute Pandemic": "#FECACA", "Recovery": "#FEF3C7",
                "Post-Pandemic": "#DCFCE7"}
REGION_ORDER = ["Europe", "Americas", "Africa", "Western Pacific", "South-East Asia", "Eastern Mediterranean"]
LABELS = {"elective_wait_weeks": "Elective wait (weeks)", "ed_4hr_pct": "ED seen within 4 hours (%)",
          "icu_occupancy_pct": "ICU occupancy (%)", "burnout_index": "Burnout index (0-100)",
          "vacancy_rate_pct": "Vacancy rate (%)", "health_spend_per_capita_usd": "Health spend per person (USD)",
          "respiratory_illness_pct": "Respiratory illness (%)", "avg_length_of_stay_days": "Length of stay (days)",
          "readmission_30d_pct": "30-day readmission (%)", "beds_per_1000": "Beds per 1,000",
          "region": "Region", "country_name": "Country"}


def setup(title):
    st.set_page_config(page_title=f"HealthCap | {title}", page_icon="🏥", layout="wide")
    ensure_default_outputs()
    sidebar()
    st.title(title)


def ensure_default_outputs():
    if not (ROOT / "outputs" / "summary.json").exists() or not (ROOT / "outputs" / "procurement_backtest.csv").exists():
        with st.spinner("First run: training models (about 20 seconds)..."):
            run(ROOT / "data", ROOT / "outputs", log=lambda *_: None)
        st.cache_data.clear()


def sidebar():
    """Dataset and focus-country pickers, shared by every page."""
    ds = datasets.list_datasets()
    ids = [d["id"] for d in ds]
    names = {d["id"]: d["name"] for d in ds}
    cur = st.session_state.get("dataset", "default")
    if cur not in ids:
        cur = "default"
    with st.sidebar:
        st.markdown("**Dataset**")
        st.session_state["dataset"] = st.selectbox("Dataset", ids, index=ids.index(cur),
                                                   format_func=names.get, label_visibility="collapsed")
        country = data()[0]
        opts = sorted(country.country_name)
        default = st.session_state.get("focus_name")
        if default not in opts:
            iso = C.FOCUS_ISO3 if C.FOCUS_ISO3 in set(country.iso3) else None
            default = country.set_index("iso3").country_name.get(iso, None) if iso else None
            default = default or report()["focus"]["name"]
        st.markdown("**Focus country** (board view)")
        st.session_state["focus_name"] = st.selectbox("Focus country", opts, index=opts.index(default),
                                                      label_visibility="collapsed")
        st.caption(label())


def dataset_id():
    return st.session_state.get("dataset", "default")


def focus_iso3():
    country = data()[0]
    name = st.session_state.get("focus_name")
    m = country[country.country_name == name]
    return m.iso3.iloc[0] if len(m) else None


def label():
    return datasets.meta(dataset_id())["label"]


def footer():
    st.caption(f"⚠️ {label()} Built for SDG 12, Health track.")


@st.cache_data(show_spinner=False)
def _data(did):
    data_dir, _ = datasets.paths(did)
    country, date, system, perf, wf = load(data_dir)
    from healthcap.data import country_quarter, country_year_wf
    cq, cy = country_quarter(perf, country), country_year_wf(wf, country)
    for d in (cq, cy):
        d["group"] = comparison_group(d)
        d["region"] = d.who_region.map(region_label)
    return country, date, system, perf, wf, cq, cy


def data():
    return _data(dataset_id())


@st.cache_data(show_spinner=False)
def _output(did, name):
    p = datasets.paths(did)[1] / name
    if p.suffix == ".json":
        return json.loads(p.read_text())
    return pd.read_csv(p)


def output(name):
    return _output(dataset_id(), name)


@st.cache_data(show_spinner=False)
def _report(did, focus, los_cut):
    d, o = datasets.paths(did)
    return ins.build(d, o, focus, los_cut)


def report(los_cut=None):
    return _report(dataset_id(), focus_iso3_safe(), los_cut)


def focus_iso3_safe():
    try:
        return focus_iso3()
    except Exception:  # noqa: BLE001  (before the sidebar has run)
        return None


@st.cache_data(show_spinner=False)
def _scenario(did, focus, los_cut, readmit, occ, co2, co2_icu, waste):
    d, o = datasets.paths(did)
    return ins.Insights(d, o, focus).scenario(los_cut, readmit, occ, co2, co2_icu, waste)


def scenario(**kw):
    a = dict(los_cut=C.LOS_CUT_DAYS, readmit=None, occ=C.GENERAL_OCCUPANCY, co2=C.CO2_KG_PER_BED_DAY,
             co2_icu=C.CO2_KG_PER_ICU_BED_DAY, waste=C.WASTE_KG_PER_BED_DAY)
    a.update(kw)
    return _scenario(dataset_id(), focus_iso3(), *a.values())


def stamp(fig, note=None, **_):
    """Label a chart with the data-source footer inside the figure (top-left), so exports carry it too."""
    fig.add_annotation(text=f"{label()}" + (f" · {note}" if note else ""), xref="paper", yref="paper",
                       x=0, y=1.02, yanchor="bottom", showarrow=False, xanchor="left",
                       font=dict(size=10, color="#64748B"))
    m = fig.layout.margin
    fig.update_layout(margin=dict(t=max(m.t or 0, 40)))
    return fig


def method_box(rep, finding_ids, title="How this was measured"):
    rows = [m for m in rep["method"] if m["finding"] in finding_ids]
    if rows:
        with st.expander(title):
            st.dataframe(pd.DataFrame(rows).drop(columns="finding"), hide_index=True, width="stretch")


def phase_bands(fig, date):
    """Shade pandemic phases on a quarter axis."""
    for ph, g in date.groupby("pandemic_phase"):
        fig.add_vrect(x0=g.year_quarter.min(), x1=g.year_quarter.max(), fillcolor=PHASE_COLORS.get(ph, "#F1F5F9"),
                      opacity=0.35, line_width=0, layer="below", annotation_text=ph,
                      annotation_position="top left", annotation_font_size=10)
    return fig
