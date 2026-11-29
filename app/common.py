import json
import sys
from pathlib import Path

import pandas as pd
import streamlit as st

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from healthcap.data import load, country_quarter, country_year_wf, comparison_group  # noqa: E402
from healthcap import config as C  # noqa: E402

OUT = ROOT / "outputs"
ACCENT = "#0F766E"
GREY = "#94A3B8"
PHASE_COLORS = {"Pre-Pandemic": "#E2E8F0", "Acute Pandemic": "#FECACA", "Recovery": "#FEF3C7",
                "Post-Pandemic": "#DCFCE7"}
LABELS = {"elective_wait_weeks": "Elective wait (weeks)", "ed_4hr_pct": "ED seen within 4 hours (%)",
          "icu_occupancy_pct": "ICU occupancy (%)", "burnout_index": "Burnout index (0-100)",
          "vacancy_rate_pct": "Vacancy rate (%)", "health_spend_per_capita_usd": "Health spend per person (USD)",
          "respiratory_illness_pct": "Respiratory illness (%)", "avg_length_of_stay_days": "Length of stay (days)",
          "readmission_30d_pct": "30-day readmission (%)", "beds_per_1000": "Beds per 1,000"}


def setup(title):
    st.set_page_config(page_title=f"HealthCap | {title}", page_icon="🏥", layout="wide")
    st.title(title)


def footer():
    st.caption(f"⚠️ {C.SYNTHETIC_FOOTER} Built for SDG 12, Health track.")


@st.cache_data
def data():
    country, date, system, perf, wf = load()
    cq, cy = country_quarter(perf, country), country_year_wf(wf, country)
    cq["group"], cy["group"] = comparison_group(cq), comparison_group(cy)
    return country, date, system, perf, wf, cq, cy


@st.cache_data
def output(name):
    p = OUT / name
    if p.suffix == ".json":
        return json.loads(p.read_text())
    return pd.read_csv(p)


def ensure_outputs():
    if not (OUT / "summary.json").exists():
        with st.spinner("First run: training models (about 20 seconds)..."):
            import train
            train.main()
        st.cache_data.clear()


def phase_bands(fig, date):
    """Shade pandemic phases on a quarter axis."""
    for ph, g in date.groupby("pandemic_phase"):
        fig.add_vrect(x0=g.year_quarter.min(), x1=g.year_quarter.max(), fillcolor=PHASE_COLORS[ph],
                      opacity=0.35, line_width=0, layer="below", annotation_text=ph,
                      annotation_position="top left", annotation_font_size=10)
    return fig
