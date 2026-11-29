"""Capacity, supply and procurement planner.

The dataset has no supply records, so supplies are modelled from activity:

  beds              = beds_per_1000 x population (thousands)
  general bed-days  = beds x 91.25 days x general occupancy (assumed)
  ICU bed-days      = beds x ICU share (assumed) x 91.25 x ICU occupancy (from data / forecast)
  consumables       = bed-days x units per bed-day (illustrative basket)
  waste, CO2        = bed-days x published per-bed-day factors

Procurement compares two ordering rules for the next 4 quarters:
  naive    : last 4 quarters of usage + 10%
  forecast : forecast usage + safety stock (z x forecast error x sqrt(4))
Any stock above actual use is over-procurement; stock past its shelf life is
treated as expired waste.
"""
import numpy as np
from scipy.stats import norm

from . import config as C

ICU_SHARE_OF_BEDS = 0.04  # illustrative: ~4% of hospital beds are intensive care


def bed_days(beds_per_1000, pop_k, icu_occ_pct, occupancy=C.GENERAL_OCCUPANCY, icu_share=ICU_SHARE_OF_BEDS):
    beds = beds_per_1000 * pop_k
    general = beds * (1 - icu_share) * C.DAYS_PER_QUARTER * occupancy
    icu = beds * icu_share * C.DAYS_PER_QUARTER * icu_occ_pct / 100
    return beds, general, icu


def impact(general_bd, icu_bd, co2_bd=C.CO2_KG_PER_BED_DAY, co2_icu=C.CO2_KG_PER_ICU_BED_DAY,
           waste_bd=C.WASTE_KG_PER_BED_DAY, units_bd=C.CONSUMABLE_UNITS_PER_BED_DAY):
    total = general_bd + icu_bd
    return {"bed_days": total,
            "co2_t": (general_bd * co2_bd + icu_bd * co2_icu) / 1000,
            "waste_t": total * waste_bd / 1000,
            "consumable_units": total * units_bd}


def capacity_scenario(bed_days_year, los_days, readmit_pct, los_cut_days=0.5, readmit_target_pct=12.5):
    """Bed-days freed by shorter stays and fewer emergency readmissions, holding first admissions fixed."""
    frac = los_cut_days / los_days + max(readmit_pct - readmit_target_pct, 0) / 100
    freed = bed_days_year * frac
    return freed, freed / (365 * C.GENERAL_OCCUPANCY)  # bed-days, equivalent beds


def procurement(last_year_usage, forecast_usage, forecast_sd_units, actual_usage,
                service_level=C.SERVICE_LEVEL, naive_buffer=C.NAIVE_BUFFER):
    z = norm.ppf(service_level)
    naive = last_year_usage * (1 + naive_buffer)
    smart = forecast_usage + z * forecast_sd_units
    return {"naive_order": naive, "forecast_order": smart, "actual_use": actual_usage,
            "naive_excess": np.maximum(naive - actual_usage, 0),
            "forecast_excess": np.maximum(smart - actual_usage, 0),
            "naive_shortfall": np.maximum(actual_usage - naive, 0),
            "forecast_shortfall": np.maximum(actual_usage - smart, 0)}
