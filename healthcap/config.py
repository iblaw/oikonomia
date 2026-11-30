"""Assumptions used to turn activity into supplies, waste and carbon.

All are editable in the app. Sources are listed in the README.
"""
GENERAL_OCCUPANCY = 0.85          # assumed general & acute bed occupancy (not in dataset)
DAYS_PER_QUARTER = 91.25

CO2_KG_PER_BED_DAY = 37.9         # UK acute trust inpatient bed-day (BMJ Innovations, 2025)
WASTE_KG_PER_BED_DAY = 5.5        # acute care unit bed-day (Prasad et al., Int J LCA, 2021)
CO2_KG_PER_ICU_BED_DAY = 138.0    # ICU bed-day (Prasad et al., 2021)

CONSUMABLE_UNITS_PER_BED_DAY = 20  # illustrative "basket" of single-use items per bed-day
SHELF_LIFE_QUARTERS = 4            # stock older than this expires
SERVICE_LEVEL = 0.95               # target probability of no stock-out
NAIVE_BUFFER = 0.10                # "last year plus 10%" ordering rule

TARGETS = ["elective_wait_weeks", "ed_4hr_pct", "icu_occupancy_pct"]
HORIZONS = [1, 2, 3, 4]
SYNTHETIC_FOOTER = "Synthetic data: simulated for the 10Alytics 2026 hackathon, not real performance."

FOCUS_ISO3 = "GBR"     # default focus country for the board view; falls back to the most strained
LOS_CUT_DAYS = 0.5     # default length-of-stay reduction in the capacity scenario
