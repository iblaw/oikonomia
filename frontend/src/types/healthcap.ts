export type PandemicPhase =
  | 'Pre-Pandemic'
  | 'Acute Pandemic'
  | 'Recovery'
  | 'Post-Pandemic'

export type CapacityIndicator =
  | 'elective_wait_weeks'
  | 'ed_4hr_pct'
  | 'icu_occupancy_pct'

export type StrainGroup = 'Resilient' | 'Stretched' | 'Under strain'

export interface CountryMeta {
  country_id: number
  iso3: string
  country_name: string
  income_group: string
  is_eu_member: boolean
  population_millions: number
}

export interface QuarterlyPoint {
  date_id: number
  year?: number
  year_quarter: string
  pandemic_phase: PandemicPhase
  icu_occupancy_pct: number
  ed_4hr_pct: number
  elective_wait_weeks: number
  avg_length_of_stay_days: number
  readmission_30d_pct: number
  beds_per_1000: number
  respiratory_illness_pct: number
}

export interface PandemicPhaseComparison {
  label: string
  prePandemic: number | null
  acutePandemic: number | null
  recovery: number | null
  postPandemic: number | null
}

export interface ExecutiveComparisonRow extends PandemicPhaseComparison {
  vacancyRatePct?: number
  burnoutIndex?: number
  underStrainPct?: number
  procurementExcessPct?: number
  forecastExcessPct?: number
  forecastStockoutRegions?: number
  supplyRegions?: number
  bedsFreed?: number
  co2AvoidedTonnes?: number
  wasteAvoidedTonnes?: number
}

export interface ForecastPoint {
  date_id: number
  year_quarter: string
  forecast: number
  lo80: number
  hi80: number
}

export interface BacktestMetricRow {
  target: CapacityIndicator
  horizon: number
  mae_model: number
  mae_naive: number
  improvement_pct: number
}

export interface RegionStrainRow {
  system_id: number
  system_code: string
  system_name: string
  country_id: number
  country_name: string
  iso3: string
  population_thousands: number
  strain_score: number
  strain_group: StrainGroup
  main_driver: string
  icu_occupancy_pct: number
  ed_4hr_pct: number
  elective_wait_weeks: number
  vacancy_rate_pct: number
  burnout_index: number
}

export interface ProcurementRegionRow {
  system_id: number
  system_code: string
  naive_order: number
  forecast_order: number
  actual_use: number
  naive_excess: number
  forecast_excess: number
  naive_shortfall: number
  forecast_shortfall: number
  actual_bed_days: number
}

export interface SupplyBaseMetrics {
  total_beds: number
  forecast_2025_icu_pct: number
  los_2024_days: number
  readmission_2024_pct: number
}

export interface SummaryData {
  forecast_mae_improvement_pct: Record<CapacityIndicator, number>
  procurement_units_naive_excess: number
  procurement_units_forecast_excess: number
  procurement_excess_cut_pct: number
  regions_stockout_naive: number
  regions_stockout_forecast: number
  naive_excess_pct_of_use: number
  forecast_excess_pct_of_use: number
  forecast_shortfall_pct_of_use: number
  strain_groups: Record<StrainGroup, number>
}

export interface ExecutiveFinding {
  id: string
  label: string
  metric: string
  delta: string
  tone: 'warning' | 'danger' | 'success' | 'neutral'
  summary: string
}

export interface ActionableInsight {
  id: string
  priority: 'Immediate' | 'Near-term' | 'Medium-term'
  pillar: 'Capacity' | 'Supply Availability' | 'Wastage & Procurement' | 'Environmental Impact'
  action: string
  targetScope: string
  expectedImpact: string
  kpiToTrack: string
}

export interface EnvironmentalScenarioInputs {
  occupancy: number
  losCutDays: number
  readmissionTargetPct: number
}

export interface EnvironmentalScenarioResult {
  totalBeds: number
  generalBedDays: number
  icuBedDays: number
  totalBedDays: number
  consumableUnits: number
  co2Tonnes: number
  wasteTonnes: number
  freedBedDays: number
  equivalentBeds: number
  avoidedCo2Tonnes: number
  avoidedWasteTonnes: number
  freedSharePct: number
}

export type WhoRegion =
  | 'Europe'
  | 'Americas'
  | 'Africa'
  | 'Western Pacific'
  | 'South-East Asia'
  | 'Eastern Mediterranean'

export type AnalysisScope =
  | { type: 'all' }
  | { type: 'region'; region: WhoRegion }
  | { type: 'country'; countryId: number }

export interface V3Finding {
  id: string
  area: string
  end_user: string
  headline: string
  value: number
  unit: string
  detail: string[]
  by_region: Record<string, number>
  by_region_label: string
}

export interface V3GlobalAction {
  who: string
  action: string
  evidence: string
  caveat: string
}

export interface V3RegionalAction {
  region: WhoRegion
  countries: number
  health_regions: number
  share_under_strain_pct: number
  main_driver: string
  most_strained_country: string
  backlog_reversed_pct: number
  countries_recovered: number
  over_order_naive_pct: number
  over_order_forecast_pct: number
  beds_freed: number
  co2_avoided_t: number
  least_efficient: string
  least_efficient_score: number
  actions: string[]
  caveat: string
}
