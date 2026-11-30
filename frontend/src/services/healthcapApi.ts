import snapshotRaw from '@/data/healthcapSnapshot.json'
import reportV3Raw from '@/data/healthcapReportV3.json'
import type {
  ActionableInsight,
  AnalysisScope,
  BacktestMetricRow,
  CapacityIndicator,
  CountryMeta,
  EnvironmentalScenarioInputs,
  EnvironmentalScenarioResult,
  ExecutiveComparisonRow,
  ExecutiveFinding,
  ForecastPoint,
  PandemicPhase,
  PandemicPhaseComparison,
  ProcurementRegionRow,
  QuarterlyPoint,
  RegionStrainRow,
  StrainGroup,
  SummaryData,
  SupplyBaseMetrics,
  V3Finding,
  V3GlobalAction,
  V3RegionalAction,
  WhoRegion,
} from '@/types/healthcap'

interface SnapshotShape {
  summary: SummaryData
  countries: CountryMeta[]
  allQuarterly: QuarterlyPoint[]
  countryQuarterly: Record<string, QuarterlyPoint[]>
  allForecast2025: Record<CapacityIndicator, ForecastPoint[]>
  countryForecast2025: Record<string, Record<CapacityIndicator, ForecastPoint[]>>
  backtestMetrics: BacktestMetricRow[]
  regionsStrain: RegionStrainRow[]
  procurementByCountry: Record<string, ProcurementRegionRow[]>
  supplyBaseByCountry: Record<string, SupplyBaseMetrics>
}

const snapshot = snapshotRaw as SnapshotShape

interface ReportV3Shape {
  report: {
    recommendation: string
    findings: V3Finding[]
    actions: V3GlobalAction[]
    regional_actions: V3RegionalAction[]
    caveats: string[]
  }
  country_regions: Record<string, { iso3: string; region: WhoRegion }>
}

const reportV3 = reportV3Raw as ReportV3Shape

export const WHO_REGIONS: WhoRegion[] = [
  'Europe',
  'Americas',
  'Africa',
  'Western Pacific',
  'South-East Asia',
  'Eastern Mediterranean',
]

export function getCountryRegion(countryId: number): WhoRegion | null {
  return reportV3.country_regions[String(countryId)]?.region ?? null
}

function resolveCountryIds(scope: AnalysisScope): number[] {
  if (scope.type === 'country') return [scope.countryId]
  if (scope.type === 'region') {
    return snapshot.countries
      .filter((c) => getCountryRegion(c.country_id) === scope.region)
      .map((c) => c.country_id)
  }
  return snapshot.countries.map((c) => c.country_id)
}

/** Constants mirrored from healthcap/config.py and healthcap/supply.py */
export const SUPPLY_CONFIG = {
  GENERAL_OCCUPANCY: 0.85,
  ICU_SHARE_OF_BEDS: 0.04,
  DAYS_PER_QUARTER: 91.25,
  CO2_KG_PER_BED_DAY: 37.9,
  CO2_KG_PER_ICU_BED_DAY: 138.0,
  WASTE_KG_PER_BED_DAY: 5.5,
  CONSUMABLE_UNITS_PER_BED_DAY: 20,
  SERVICE_LEVEL_PCT: 95,
  NAIVE_BUFFER_PCT: 10,
  SYNTHETIC_FOOTER:
    'Synthetic data: simulated for the 10Alytics 2026 hackathon, not real performance.',
} as const

export const INDICATOR_META: Record<
  CapacityIndicator,
  { label: string; unit: string; shortLabel: string; betterDirection: 'lower' | 'higher' }
> = {
  elective_wait_weeks: {
    label: 'Elective wait (weeks)',
    shortLabel: 'Elective Wait',
    unit: 'wks',
    betterDirection: 'lower',
  },
  ed_4hr_pct: {
    label: 'ED seen within 4 hours (%)',
    shortLabel: 'ED 4-Hour %',
    unit: '%',
    betterDirection: 'higher',
  },
  icu_occupancy_pct: {
    label: 'ICU occupancy (%)',
    shortLabel: 'ICU Occupancy',
    unit: '%',
    betterDirection: 'lower',
  },
}

export const DRIVER_LABELS: Record<string, string> = {
  icu_occupancy_pct: 'ICU occupancy',
  ed_4hr_pct: 'ED 4-hour performance',
  elective_wait_weeks: 'Elective wait',
  vacancy_rate_pct: 'Staff vacancy rate',
  burnout_index: 'Staff burnout',
}

export function getCountries(region?: WhoRegion | 'ALL'): CountryMeta[] {
  if (!region || region === 'ALL') return snapshot.countries
  return snapshot.countries.filter((c) => getCountryRegion(c.country_id) === region)
}

export function getSummary(): SummaryData {
  return snapshot.summary
}

export function getBacktestMetrics(): BacktestMetricRow[] {
  return snapshot.backtestMetrics
}

/**
 * Executive findings grounded directly in the HealthCap 2018-2024 analysis & summary.json.
 * In production, your teammate can swap this to read from a live FastAPI endpoint.
 */
export function getExecutiveFindings(): ExecutiveFinding[] {
  const s = snapshot.summary
  return [
    {
      id: 'capacity-shock',
      label: 'Emergency Rooms Still Struggling',
      metric: '63.0% seen on time',
      delta: 'No country has fully bounced back to 2019 levels',
      tone: 'danger',
      summary:
        'During the pandemic peak, intensive care units were pushed from 71% to 81% full. Emergency departments still haven\'t recovered — fewer patients are seen within 4 hours than before the pandemic.',
    },
    {
      id: 'divergent-recovery',
      label: 'Patient Waiting Times Vary Widely',
      metric: '15.4 weeks (UK)',
      delta: '5 countries recovered, the UK barely improved',
      tone: 'warning',
      summary:
        'Sweden, Finland, Denmark, Germany, and Norway brought waiting lists back to normal by mid-2023. The UK still has waits nearly double its 2019 level, with all 12 regions flagged as under strain.',
    },
    {
      id: 'procurement-waste',
      label: 'Forecast-led ordering reduces modelled excess',
      metric: `${s.procurement_excess_cut_pct.toFixed(0)}% less modelled excess`,
      delta: `Excess dropped from ${s.naive_excess_pct_of_use.toFixed(1)}% to ${s.forecast_excess_pct_of_use.toFixed(1)}%`,
      tone: 'success',
      summary:
        `In the synthetic 2024 backtest, forecast-led ordering reduced modelled supply excess versus a "last year + 10%" rule. ${s.regions_stockout_forecast} of 212 regions had a modelled shortfall; this is not observed stockout data.`,
    },
    {
      id: 'env-workforce',
      label: 'Shorter Stays Save Beds & Cut Emissions',
      metric: '~3.7M bed-days freed',
      delta: '≈150k tonnes CO₂ and 20k tonnes waste avoided (UK)',
      tone: 'success',
      summary:
        'Helping patients go home half a day sooner and reducing unnecessary readmissions frees up roughly 11,800 hospital beds in the UK — and avoids the carbon and waste those beds would generate.',
    },
  ]
}

export function getBoardRecommendation() {
  return {
    title: 'Order Supplies Smarter and Help Patients Leave Hospital Sooner',
    rationale:
      'Simply building more beds hasn\'t driven recovery in any country. The quickest wins come from ordering supplies based on actual forecasts instead of guesswork, while helping patients get home faster and reducing unnecessary return visits — especially in the 47 regions still under the most pressure.',
    targets: [
      'Replace the "order 10% more than last year" habit with data-driven supply forecasting',
      'Focus discharge improvements and readmission prevention on the most strained regions (all 12 UK regions)',
      'Use freed-up bed capacity to either treat more patients or reduce carbon emissions and clinical waste',
    ],
  }
}

export function getCapacitySeries(
  scope: AnalysisScope,
  indicator: CapacityIndicator,
): Array<{
  year_quarter: string
  pandemic_phase: string
  actual: number | null
  forecast: number | null
  intervalRange: [number, number] | null
}> {
  let hist: QuarterlyPoint[] = []
  let fc: ForecastPoint[] = []

  if (scope.type === 'all') {
    hist = snapshot.allQuarterly
    fc = snapshot.allForecast2025[indicator]
  } else if (scope.type === 'country') {
    hist = snapshot.countryQuarterly[String(scope.countryId)] ?? []
    fc = snapshot.countryForecast2025[String(scope.countryId)]?.[indicator] ?? []
  } else {
    const ids = resolveCountryIds(scope)
    const firstHist = snapshot.countryQuarterly[String(ids[0])] ?? []
    hist = firstHist.map((pt, idx) => {
      const vals = ids
        .map((id) => snapshot.countryQuarterly[String(id)]?.[idx]?.[indicator])
        .filter((v): v is number => typeof v === 'number')
      const mean = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0
      return { ...pt, [indicator]: Number(mean.toFixed(2)) }
    })

    const firstFc = snapshot.countryForecast2025[String(ids[0])]?.[indicator] ?? []
    fc = firstFc.map((f, idx) => {
      const fcs = ids
        .map((id) => snapshot.countryForecast2025[String(id)]?.[indicator]?.[idx])
        .filter((x): x is ForecastPoint => Boolean(x))
      const n = fcs.length || 1
      return {
        date_id: f.date_id,
        year_quarter: f.year_quarter,
        forecast: Number((fcs.reduce((a, b) => a + b.forecast, 0) / n).toFixed(2)),
        lo80: Number((fcs.reduce((a, b) => a + b.lo80, 0) / n).toFixed(2)),
        hi80: Number((fcs.reduce((a, b) => a + b.hi80, 0) / n).toFixed(2)),
      }
    })
  }

  const rows: Array<{
    year_quarter: string
    pandemic_phase: string
    actual: number | null
    forecast: number | null
    intervalRange: [number, number] | null
  }> = hist.map((pt, idx) => {
    const val = pt[indicator]
    const isLast = idx === hist.length - 1
    return {
      year_quarter: pt.year_quarter,
      pandemic_phase: pt.pandemic_phase,
      actual: val,
      forecast: isLast ? val : null,
      intervalRange: isLast ? [val, val] : null,
    }
  })

  for (const f of fc) {
    rows.push({
      year_quarter: f.year_quarter,
      pandemic_phase: 'Forecast 2025',
      actual: null,
      forecast: f.forecast,
      intervalRange: [f.lo80, f.hi80],
    })
  }
  return rows
}

export function getStrainBreakdown(scope: AnalysisScope): {
  counts: Record<StrainGroup, number>
  populationMillions: Record<StrainGroup, number>
  weightedScore: number
  topRegions: RegionStrainRow[]
} {
  const allowedIds = new Set(resolveCountryIds(scope))
  const filtered =
    scope.type === 'all'
      ? snapshot.regionsStrain
      : snapshot.regionsStrain.filter((r) => allowedIds.has(r.country_id))

  const counts: Record<StrainGroup, number> = {
    'Under strain': 0,
    Stretched: 0,
    Resilient: 0,
  }
  const popK: Record<StrainGroup, number> = {
    'Under strain': 0,
    Stretched: 0,
    Resilient: 0,
  }
  let weightedNum = 0
  let totalPop = 0

  for (const r of filtered) {
    counts[r.strain_group] += 1
    popK[r.strain_group] += r.population_thousands
    weightedNum += r.strain_score * r.population_thousands
    totalPop += r.population_thousands
  }

  return {
    counts,
    populationMillions: {
      'Under strain': Math.round(popK['Under strain'] / 1000),
      Stretched: Math.round(popK.Stretched / 1000),
      Resilient: Math.round(popK.Resilient / 1000),
    },
    weightedScore: totalPop > 0 ? Number((weightedNum / totalPop).toFixed(1)) : 0,
    topRegions: filtered.slice(0, 8),
  }
}

export function getProcurementAnalysis(scope: AnalysisScope): {
  naiveExcessPct: number
  forecastExcessPct: number
  excessCutPct: number
  stockoutRegionsForecast: number
  totalRegions: number
  shortfallPctOfUse: number
  totalActualUseUnits: number
  totalForecastOrderUnits: number
  totalNaiveExcessUnits: number
  totalForecastExcessUnits: number
  chartRows: Array<{
    label: string
    naiveExcessM: number
    forecastExcessM: number
    actualUseM: number
  }>
} {
  if (scope.type === 'all' || scope.type === 'region') {
    const targetIds = new Set(resolveCountryIds(scope))
    const scopedCountries = snapshot.countries.filter((c) => targetIds.has(c.country_id))
    const countryRows = scopedCountries
      .map((c) => {
        const regs = snapshot.procurementByCountry[String(c.country_id)] ?? []
        const naiveEx = regs.reduce((s, r) => s + r.naive_excess, 0)
        const fcEx = regs.reduce((s, r) => s + r.forecast_excess, 0)
        const actual = regs.reduce((s, r) => s + r.actual_use, 0)
        return {
          label: c.iso3,
          naiveExcessM: Number((naiveEx / 1e6).toFixed(1)),
          forecastExcessM: Number((fcEx / 1e6).toFixed(1)),
          actualUseM: Number((actual / 1e6).toFixed(1)),
        }
      })
      .sort((a, b) => b.naiveExcessM - a.naiveExcessM)
      .slice(0, 12)

    const allRegs = scopedCountries.flatMap(
      (c) => snapshot.procurementByCountry[String(c.country_id)] ?? [],
    )
    const totalActual = allRegs.reduce((s, r) => s + r.actual_use, 0)
    const totalFcOrder = allRegs.reduce((s, r) => s + r.forecast_order, 0)
    const totalNaiveEx = allRegs.reduce((s, r) => s + r.naive_excess, 0)
    const totalFcEx = allRegs.reduce((s, r) => s + r.forecast_excess, 0)
    const totalShort = allRegs.reduce((s, r) => s + r.forecast_shortfall, 0)
    const stockouts = allRegs.filter((r) => r.forecast_shortfall > 0).length

    return {
      naiveExcessPct: totalActual > 0 ? Number(((100 * totalNaiveEx) / totalActual).toFixed(1)) : 0,
      forecastExcessPct: totalActual > 0 ? Number(((100 * totalFcEx) / totalActual).toFixed(1)) : 0,
      excessCutPct:
        totalNaiveEx > 0 ? Number((100 * (1 - totalFcEx / totalNaiveEx)).toFixed(0)) : 0,
      stockoutRegionsForecast: stockouts,
      totalRegions: allRegs.length,
      shortfallPctOfUse: totalActual > 0 ? Number(((100 * totalShort) / totalActual).toFixed(2)) : 0,
      totalActualUseUnits: totalActual,
      totalForecastOrderUnits: totalFcOrder,
      totalNaiveExcessUnits: totalNaiveEx,
      totalForecastExcessUnits: totalFcEx,
      chartRows: countryRows,
    }
  }

  const regs = snapshot.procurementByCountry[String(scope.countryId)] ?? []
  const totalActual = regs.reduce((s, r) => s + r.actual_use, 0)
  const totalFcOrder = regs.reduce((s, r) => s + r.forecast_order, 0)
  const totalNaiveEx = regs.reduce((s, r) => s + r.naive_excess, 0)
  const totalFcEx = regs.reduce((s, r) => s + r.forecast_excess, 0)
  const totalShort = regs.reduce((s, r) => s + r.forecast_shortfall, 0)
  const stockouts = regs.filter((r) => r.forecast_shortfall > 0).length

  return {
    naiveExcessPct: totalActual > 0 ? Number(((100 * totalNaiveEx) / totalActual).toFixed(1)) : 0,
    forecastExcessPct: totalActual > 0 ? Number(((100 * totalFcEx) / totalActual).toFixed(1)) : 0,
    excessCutPct:
      totalNaiveEx > 0 ? Number((100 * (1 - totalFcEx / totalNaiveEx)).toFixed(0)) : 0,
    stockoutRegionsForecast: stockouts,
    totalRegions: regs.length,
    shortfallPctOfUse: totalActual > 0 ? Number(((100 * totalShort) / totalActual).toFixed(2)) : 0,
    totalActualUseUnits: totalActual,
    totalForecastOrderUnits: totalFcOrder,
    totalNaiveExcessUnits: totalNaiveEx,
    totalForecastExcessUnits: totalFcEx,
    chartRows: regs.map((r) => ({
      label: r.system_code,
      naiveExcessM: Number((r.naive_excess / 1e6).toFixed(2)),
      forecastExcessM: Number((r.forecast_excess / 1e6).toFixed(2)),
      actualUseM: Number((r.actual_use / 1e6).toFixed(2)),
    })),
  }
}

export function getSupplyBase(scope: AnalysisScope): SupplyBaseMetrics {
  if (scope.type === 'country') {
    return (
      snapshot.supplyBaseByCountry[String(scope.countryId)] ?? {
        total_beds: 0,
        forecast_2025_icu_pct: 75,
        los_2024_days: 6.5,
        readmission_2024_pct: 13.0,
      }
    )
  }

  const ids = resolveCountryIds(scope)
  const items = ids
    .map((id) => snapshot.supplyBaseByCountry[String(id)])
    .filter((b): b is SupplyBaseMetrics => Boolean(b))
  const totalBeds = items.reduce((s, b) => s + b.total_beds, 0)
  if (totalBeds <= 0) {
    return {
      total_beds: 0,
      forecast_2025_icu_pct: 75,
      los_2024_days: 6.5,
      readmission_2024_pct: 13.0,
    }
  }
  const icuWeighted =
    items.reduce((s, b) => s + b.forecast_2025_icu_pct * b.total_beds, 0) / totalBeds
  const losWeighted = items.reduce((s, b) => s + b.los_2024_days * b.total_beds, 0) / totalBeds
  const readmWeighted =
    items.reduce((s, b) => s + b.readmission_2024_pct * b.total_beds, 0) / totalBeds

  return {
    total_beds: Math.round(totalBeds),
    forecast_2025_icu_pct: Number(icuWeighted.toFixed(2)),
    los_2024_days: Number(losWeighted.toFixed(2)),
    readmission_2024_pct: Number(readmWeighted.toFixed(2)),
  }
}

/**
 * Mirrors healthcap/supply.py (bed_days, impact, capacity_scenario) for interactive UI sliders.
 */
export function calculateEnvironmentalScenario(
  scope: AnalysisScope,
  params: EnvironmentalScenarioInputs,
): EnvironmentalScenarioResult {
  const base = getSupplyBase(scope)
  const beds = base.total_beds
  const generalBedDays =
    beds *
    (1 - SUPPLY_CONFIG.ICU_SHARE_OF_BEDS) *
    SUPPLY_CONFIG.DAYS_PER_QUARTER *
    params.occupancy *
    4
  const icuBedDays =
    beds *
    SUPPLY_CONFIG.ICU_SHARE_OF_BEDS *
    SUPPLY_CONFIG.DAYS_PER_QUARTER *
    (base.forecast_2025_icu_pct / 100) *
    4
  const totalBedDays = generalBedDays + icuBedDays

  const co2Tonnes =
    (generalBedDays * SUPPLY_CONFIG.CO2_KG_PER_BED_DAY +
      icuBedDays * SUPPLY_CONFIG.CO2_KG_PER_ICU_BED_DAY) /
    1000
  const wasteTonnes = (totalBedDays * SUPPLY_CONFIG.WASTE_KG_PER_BED_DAY) / 1000
  const consumableUnits = totalBedDays * SUPPLY_CONFIG.CONSUMABLE_UNITS_PER_BED_DAY

  const freedFrac =
    params.losCutDays / Math.max(base.los_2024_days, 1) +
    Math.max(base.readmission_2024_pct - params.readmissionTargetPct, 0) / 100
  const freedBedDays = totalBedDays * freedFrac
  const equivalentBeds = freedBedDays / (365 * params.occupancy)

  const icuShareActual = totalBedDays > 0 ? icuBedDays / totalBedDays : 0
  const avoidedGeneral = freedBedDays * (1 - icuShareActual)
  const avoidedIcu = freedBedDays * icuShareActual
  const avoidedCo2Tonnes =
    (avoidedGeneral * SUPPLY_CONFIG.CO2_KG_PER_BED_DAY +
      avoidedIcu * SUPPLY_CONFIG.CO2_KG_PER_ICU_BED_DAY) /
    1000
  const avoidedWasteTonnes = (freedBedDays * SUPPLY_CONFIG.WASTE_KG_PER_BED_DAY) / 1000

  return {
    totalBeds: Math.round(beds),
    generalBedDays,
    icuBedDays,
    totalBedDays,
    consumableUnits,
    co2Tonnes,
    wasteTonnes,
    freedBedDays,
    equivalentBeds,
    avoidedCo2Tonnes,
    avoidedWasteTonnes,
    freedSharePct: totalBedDays > 0 ? (100 * freedBedDays) / totalBedDays : 0,
  }
}

export function getActionableInsights(): ActionableInsight[] {
  return [
    {
      id: 'act-1',
      priority: 'Immediate',
      pillar: 'Wastage & Procurement',
      action:
        'Stop guessing how many supplies to order. Switch to a data-driven forecasting system that orders based on predicted need plus a small safety buffer.',
      targetScope: 'All 212 health-system regions',
      expectedImpact: 'Cuts unnecessary ordering from 11.1% to 2.2% of actual use — an 80% reduction in wasted supplies.',
      kpiToTrack: 'Percentage of supplies ordered that go unused',
    },
    {
      id: 'act-2',
      priority: 'Immediate',
      pillar: 'Capacity',
      action:
        'Send extra workforce and retention support to the 47 regions under the most pressure, including all 12 UK regions.',
      targetScope: '47 regions flagged as "Under Strain"',
      expectedImpact:
        'Directly tackles staff vacancies and burnout — the two biggest drivers of long patient waiting times.',
      kpiToTrack: 'Regional pressure score (0–100) and staff vacancy rate',
    },
    {
      id: 'act-3',
      priority: 'Near-term',
      pillar: 'Environmental Impact',
      action:
        'Improve discharge planning and follow-up care so patients go home half a day sooner and fewer return within 30 days unnecessarily.',
      targetScope: 'Hospitals with the longest average stays and highest return rates',
      expectedImpact:
        'Frees up ~3.7M bed-days per year in the UK alone (roughly 11,800 beds), avoiding approximately 150,000 tonnes of CO₂ and 20,000 tonnes of clinical waste.',
      kpiToTrack: 'Average hospital stay (days), 30-day return rate, CO₂ tonnes saved',
    },
    {
      id: 'act-4',
      priority: 'Medium-term',
      pillar: 'Supply Availability',
      action:
        'Set aside extra safety stock for the 6 regions most at risk of running short, and re-check the forecast accuracy every quarter.',
      targetScope: 'Regions with the most variable demand',
      expectedImpact:
        'Keeps supply reliability above 95% while making sure expired stock waste stays near zero.',
      kpiToTrack: 'Number of stock-out incidents and forecast accuracy improvement',
    },
  ]
}

export function getExecutiveFindingsV3(): V3Finding[] {
  return reportV3.report.findings
}

export function getPandemicPhaseComparison(
  region: WhoRegion | 'ALL',
): PandemicPhaseComparison[] {
  const groupedCountries =
    region === 'ALL'
      ? WHO_REGIONS.map((whoRegion) => ({
          label: whoRegion,
          countryIds: snapshot.countries
            .filter((country) => getCountryRegion(country.country_id) === whoRegion)
            .map((country) => country.country_id),
        }))
      : snapshot.countries
          .filter((country) => getCountryRegion(country.country_id) === region)
          .map((country) => ({
            label: country.country_name,
            countryIds: [country.country_id],
          }))
          .sort((a, b) => a.label.localeCompare(b.label))

  const phases: Array<{
    phase: PandemicPhase
    key: keyof Omit<PandemicPhaseComparison, 'label'>
  }> = [
    { phase: 'Pre-Pandemic', key: 'prePandemic' },
    { phase: 'Acute Pandemic', key: 'acutePandemic' },
    { phase: 'Recovery', key: 'recovery' },
    { phase: 'Post-Pandemic', key: 'postPandemic' },
  ]

  return groupedCountries.map(({ label, countryIds }) => {
    const comparison: PandemicPhaseComparison = {
      label,
      prePandemic: null,
      acutePandemic: null,
      recovery: null,
      postPandemic: null,
    }

    for (const { phase, key } of phases) {
      const countryMeans = countryIds
        .map((countryId) => {
          const values = (snapshot.countryQuarterly[String(countryId)] ?? [])
            .filter((point) => point.pandemic_phase === phase)
            .map((point) => point.icu_occupancy_pct)
          return values.length
            ? values.reduce((sum, value) => sum + value, 0) / values.length
            : null
        })
        .filter((value): value is number => value !== null)

      comparison[key] =
        countryMeans.length > 0
          ? Number(
              (
                countryMeans.reduce((sum, value) => sum + value, 0) /
                countryMeans.length
              ).toFixed(1),
            )
          : null
    }

    return comparison
  })
}

export function getExecutiveComparisonRows(
  findingId: string,
  region: WhoRegion | 'ALL',
): ExecutiveComparisonRow[] {
  const groups =
    region === 'ALL'
      ? WHO_REGIONS.map((whoRegion) => ({
          label: whoRegion,
          countries: snapshot.countries.filter(
            (country) => getCountryRegion(country.country_id) === whoRegion,
          ),
        }))
      : snapshot.countries
          .filter((country) => getCountryRegion(country.country_id) === region)
          .map((country) => ({ label: country.country_name, countries: [country] }))
          .sort((a, b) => a.label.localeCompare(b.label))

  const mean = (values: number[]) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
  const rows: ExecutiveComparisonRow[] = []

  for (const group of groups) {
    const countryIds = group.countries.map((country) => country.country_id)
    if (!countryIds.length) continue

    const row: ExecutiveComparisonRow = {
      label: group.label,
      prePandemic: null,
      acutePandemic: null,
      recovery: null,
      postPandemic: null,
    }

    if (findingId === 'backlog') {
      const phaseMetrics = [
        ['Pre-Pandemic', 'prePandemic'],
        ['Acute Pandemic', 'acutePandemic'],
        ['Recovery', 'recovery'],
        ['Post-Pandemic', 'postPandemic'],
      ] as const

      for (const [phase, key] of phaseMetrics) {
        row[key] = mean(
          countryIds
            .map((countryId) =>
              mean(
                (snapshot.countryQuarterly[String(countryId)] ?? [])
                  .filter((point) => point.pandemic_phase === phase)
                  .map((point) => point.elective_wait_weeks),
              ),
            )
            .filter((value): value is number => value !== null),
        )
      }
    } else if (findingId === 'resources') {
      const countryWorkforce = countryIds
        .map((countryId) => {
          const systems = snapshot.regionsStrain.filter(
            (system) => system.country_id === countryId,
          )
          if (!systems.length) return null
          return {
            vacancyRatePct: mean(systems.map((system) => system.vacancy_rate_pct)),
            burnoutIndex: mean(systems.map((system) => system.burnout_index)),
            underStrainPct:
              (100 * systems.filter((system) => system.strain_group === 'Under strain').length) /
              systems.length,
          }
        })
        .filter(
          (
            value,
          ): value is {
            vacancyRatePct: number
            burnoutIndex: number
            underStrainPct: number
          } =>
            value !== null &&
            value.vacancyRatePct !== null &&
            value.burnoutIndex !== null,
        )

      row.vacancyRatePct = mean(
        countryWorkforce.map((value) => value.vacancyRatePct),
      ) ?? undefined
      row.burnoutIndex = mean(
        countryWorkforce.map((value) => value.burnoutIndex),
      ) ?? undefined
      row.underStrainPct = mean(
        countryWorkforce.map((value) => value.underStrainPct),
      ) ?? undefined
    } else if (findingId === 'supplies') {
      const procurement = countryIds.flatMap(
        (countryId) => snapshot.procurementByCountry[String(countryId)] ?? [],
      )
      const actualUse = procurement.reduce((sum, system) => sum + system.actual_use, 0)
      const naiveExcess = procurement.reduce((sum, system) => sum + system.naive_excess, 0)
      const forecastExcess = procurement.reduce(
        (sum, system) => sum + system.forecast_excess,
        0,
      )
      const scenarios = countryIds.map((countryId) =>
        calculateEnvironmentalScenario(
          { type: 'country', countryId },
          {
            occupancy: SUPPLY_CONFIG.GENERAL_OCCUPANCY,
            losCutDays: 0.5,
            readmissionTargetPct: 12.5,
          },
        ),
      )

      row.procurementExcessPct =
        actualUse > 0 ? (100 * naiveExcess) / actualUse : undefined
      row.forecastExcessPct =
        actualUse > 0 ? (100 * forecastExcess) / actualUse : undefined
      row.forecastStockoutRegions = procurement.filter(
        (system) => system.forecast_shortfall > 0,
      ).length
      row.supplyRegions = procurement.length
      row.bedsFreed = scenarios.reduce((sum, scenario) => sum + scenario.equivalentBeds, 0)
      row.co2AvoidedTonnes = scenarios.reduce(
        (sum, scenario) => sum + scenario.avoidedCo2Tonnes,
        0,
      )
      row.wasteAvoidedTonnes = scenarios.reduce(
        (sum, scenario) => sum + scenario.avoidedWasteTonnes,
        0,
      )
    }

    rows.push(row)
  }

  return rows
}

export function getBoardRecommendationV3(region: WhoRegion | 'ALL'): {
  headline: string
  regionalNote: string | null
  regionalAction: V3RegionalAction | null
} {
  const regAction =
    region === 'ALL'
      ? null
      : (reportV3.report.regional_actions.find((r) => r.region === region) ?? null)
  return {
    headline: regAction
      ? `Address ${regAction.main_driver} first, starting with ${regAction.most_strained_country}.`
      : reportV3.report.recommendation,
    regionalNote: regAction ? regAction.actions[0] ?? null : null,
    regionalAction: regAction,
  }
}

export function getRegionalActions(region: WhoRegion | 'ALL'): V3RegionalAction[] {
  if (region === 'ALL') return reportV3.report.regional_actions
  return reportV3.report.regional_actions.filter((r) => r.region === region)
}

export function getGlobalActionsV3(): V3GlobalAction[] {
  return reportV3.report.actions
}

export function getCaveatsV3(): string[] {
  return reportV3.report.caveats
}
