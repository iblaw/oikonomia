import streamlit as st

from common import setup, footer, ROOT

setup("Method notes and assumptions")
st.markdown((ROOT / "METHOD.md").read_text())
footer()
