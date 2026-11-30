import {
  Activity,
  Banknote,
  Boxes,
  HeartPulse,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { QuarterlyResourceOutlook } from '@/components/overview/QuarterlyResourceOutlook'
import {
  calculateEnvironmentalScenario,
  getCountries,
  getBacktestMetrics,
  getProcurementAnalysis,
  INDICATOR_META,
  SUPPLY_CONFIG,
} from '@/services/healthcapApi'
import {
  getResourcePortfolio as getScopedPortfolio,
  RESOURCE_PORTFOLIO_SNAPSHOT,
} from '@/services/resourcePortfolio'
import type { AnalysisScope, WhoRegion } from '@/types/healthcap'

interface ResourcePortfolioSectionProps {
  selectedRegion: WhoRegion | 'ALL'
}

interface MeasureRow {
  label: string
  value: string
  note?: string
}

const numberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 1 })

function formatValue(value: number | null, suffix = ''): string {
  return value === null ? 'Not available' : `${numberFormat.format(value)}${suffix}`
}

function MetricRows({ rows }: { rows: MeasureRow[] }) {
  return (
    <dl className="space-y-2.5">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-start justify-between gap-3 border-b border-slate-200/70 pb-2 last:border-0 last:pb-0"
        >
          <div className="min-w-0">
            <dt className="text-xs font-medium text-slate-700">{row.label}</dt>
            {row.note && <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{row.note}</p>}
          </div>
          <dd className="shrink-0 text-right text-sm font-semibold tabular-nums text-slate-900">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function PortfolioCard({
  title,
  icon,
  status,
  children,
}: {
  title: string
  icon: ReactNode
  status: string
  children: ReactNode
}) {
  return (
    <Card className="white-panel flex h-full flex-col border-slate-200/90 bg-white">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black text-white">
              {icon}
            </span>
            <CardTitle>{title}</CardTitle>
          </div>
          <Badge variant="neutral">{status}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        {children}
      </CardContent>
    </Card>
  )
}

function EvidenceMetric({
  title,
  value,
  label,
  detail,
}: {
  title: string
  value: string
  label: string
  detail: string
}) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-3.5">
      <p className="text-xs font-semibold text-slate-900">{title}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</p>
      <p className="text-[11px] font-medium text-slate-700">{label}</p>
      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{detail}</p>
    </div>
  )
}

export function ResourcePortfolioSection({
  selectedRegion,
}: ResourcePortfolioSectionProps) {
  const portfolio = getScopedPortfolio(selectedRegion)
  const scope: AnalysisScope =
    selectedRegion === 'ALL'
      ? { type: 'all' }
      : { type: 'region', region: selectedRegion }
  const procurement = getProcurementAnalysis(scope)
  const backtestMetrics = getBacktestMetrics()
  const averageAccuracyImprovement = (target: keyof typeof INDICATOR_META) => {
    const targetMetrics = backtestMetrics.filter((metric) => metric.target === target)
    if (targetMetrics.length === 0) return null
    return targetMetrics.reduce((total, metric) => total + metric.improvement_pct, 0) /
      targetMetrics.length
  }
  const countries = getCountries(selectedRegion)
  const scenario = countries.reduce(
    (total, country) => {
      const current = calculateEnvironmentalScenario(
        { type: 'country', countryId: country.country_id },
        {
          occupancy: SUPPLY_CONFIG.GENERAL_OCCUPANCY,
          losCutDays: 0.5,
          readmissionTargetPct: 12.5,
        },
      )
      return {
        equivalentBeds: total.equivalentBeds + current.equivalentBeds,
        avoidedCo2Tonnes: total.avoidedCo2Tonnes + current.avoidedCo2Tonnes,
        avoidedWasteTonnes: total.avoidedWasteTonnes + current.avoidedWasteTonnes,
      }
    },
    { equivalentBeds: 0, avoidedCo2Tonnes: 0, avoidedWasteTonnes: 0 },
  )
  const scopeLabel = selectedRegion === 'ALL' ? 'Global' : selectedRegion
  const period = RESOURCE_PORTFOLIO_SNAPSHOT.metadata.latest_performance_period
  const workforceYear =
    RESOURCE_PORTFOLIO_SNAPSHOT.metadata.latest_workforce_survey_year

  return (
    <section id="resource-portfolios" className="motion-reveal min-w-0 space-y-4">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Resource portfolio
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
          Review manpower, materials, money, and health need together for {scopeLabel}.
          Figures are synthetic planning examples, not current operational data.
        </p>
      </div>

      <QuarterlyResourceOutlook scope={scope} scopeLabel={scopeLabel} />

      <div className="rounded-xl border border-slate-300 bg-slate-50 p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Evidence from the current prototype
          </h3>
          <Badge variant="neutral">Synthetic-data backtests</Badge>
        </div>
        <div className="grid gap-2.5 md:grid-cols-3">
          <EvidenceMetric
            title="Hospital forecast accuracy"
            value={`${formatValue(averageAccuracyImprovement('elective_wait_weeks'), '%')}`}
            label="Lower average error for elective waits"
            detail={`Across 1-4 quarter forecasts, compared with a no-change baseline. ED access: ${formatValue(averageAccuracyImprovement('ed_4hr_pct'), '%')} lower error; ICU occupancy: ${formatValue(averageAccuracyImprovement('icu_occupancy_pct'), '%')}. Tested on synthetic 2024 data.`}
          />
          <EvidenceMetric
            title="Supply-ordering backtest"
            value={`${formatValue(procurement.naiveExcessPct, '%')} to ${formatValue(procurement.forecastExcessPct, '%')}`}
            label="Rule-of-thumb to forecast-led excess, as share of modelled use"
            detail={`Forecast-led ordering reduced modelled excess by ${procurement.excessCutPct}%. ${procurement.stockoutRegionsForecast} of ${procurement.totalRegions} regions had a modelled shortfall (${formatValue(procurement.shortfallPctOfUse, '%')} of use). Synthetic 2024 backtest, not observed inventory.`}
          />
          <EvidenceMetric
            title="What this does not prove yet"
            value="Pilot needed"
            label="Operational outcomes have not been measured"
            detail="Patient activity, real stockouts, expiry, and waste records are not in the dataset. A local pilot must compare these outcomes before and after decisions."
          />
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-600">
          These backtests show how the models performed on synthetic historical data. They do
          not show that using the recommendations has served more patients, prevented real
          stockouts, or reduced actual waste.
        </p>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <PortfolioCard
          title="Manpower"
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
          status={`Synthetic, ${workforceYear}`}
        >
          <p className="text-xs leading-relaxed text-slate-600">
            Annual workforce context at fictional regional level. It does not show
            rosters, shifts, specialty mix, or safe staffed capacity.
          </p>
          <MetricRows
            rows={[
              { label: 'Doctors per 1,000 people', value: formatValue(portfolio.manpower.doctors_per_1000) },
              { label: 'Nurses per 1,000 people', value: formatValue(portfolio.manpower.nurses_per_1000) },
              { label: 'Vacancy rate', value: formatValue(portfolio.manpower.vacancy_rate_pct, '%') },
              { label: 'Burnout index', value: formatValue(portfolio.manpower.burnout_index, ' / 100') },
              { label: 'International recruitment', value: formatValue(portfolio.manpower.international_recruit_pct, '%') },
            ]}
          />
        </PortfolioCard>

        <PortfolioCard
          title="Materials"
          icon={<Boxes className="h-4 w-4" aria-hidden="true" />}
          status="Modelled"
        >
          <p className="text-xs leading-relaxed text-slate-600">
            Consumable estimates come from bed-days and assumed use, not real
            purchase orders or inventory.
          </p>
          <MetricRows
            rows={[
              {
                label: 'Over-ordering, rule-of-thumb baseline',
                value: formatValue(procurement.naiveExcessPct, '% of modelled use'),
                note: '2024 backtest',
              },
              {
                label: 'Over-ordering, forecast-led estimate',
                value: formatValue(procurement.forecastExcessPct, '% of modelled use'),
                note: '2024 backtest; not observed savings',
              },
              {
                label: 'Regions with modelled shortfall',
                value: `${procurement.stockoutRegionsForecast} of ${procurement.totalRegions}`,
                note: 'Not observed stockout events',
              },
            ]}
          />
          <p className="rounded-md bg-slate-100 px-2.5 py-2 text-[11px] leading-relaxed text-slate-600">
            Missing: product catalogues, usable stock, actual consumption, supplier
            lead times, lot/expiry details, and stockout duration.
          </p>
        </PortfolioCard>

        <PortfolioCard
          title="Money"
          icon={<Banknote className="h-4 w-4" aria-hidden="true" />}
          status={`Synthetic, ${period}`}
        >
          <p className="text-xs leading-relaxed text-slate-600">
            Simulated national health spending is shown as context, not a facility
            budget, insurance record, or explanation of outcomes.
          </p>
          <MetricRows
            rows={[
              {
                label: 'Health spending per person',
                value: portfolio.money.health_spend_per_capita_usd === null
                  ? 'Not available'
                  : `$${numberFormat.format(portfolio.money.health_spend_per_capita_usd)} / year`,
                note: 'Annualised USD',
              },
            ]}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <ContextCounts
              title="Income groups"
              counts={portfolio.context.income_group_counts}
            />
            <ContextCounts
              title="Healthcare model labels"
              counts={portfolio.context.healthcare_model_counts}
            />
          </div>
          <p className="text-[11px] leading-relaxed text-slate-500">
            Healthcare model labels are simplified editorial classifications.
            Budgets, payer mix, insurance coverage, and out-of-pocket burden are absent.
          </p>
        </PortfolioCard>

        <PortfolioCard
          title="Demand and health need"
          icon={<HeartPulse className="h-4 w-4" aria-hidden="true" />}
          status={`Synthetic, ${period}`}
        >
          <p className="text-xs leading-relaxed text-slate-600">
            Disease measures are not interchangeable. Recorded rates reflect
            diagnostic access and reporting as well as underlying need.
          </p>
          <MetricRows
            rows={[
              { label: 'Recorded cardiovascular prevalence', value: formatValue(portfolio.demand.cardiovascular_prevalence_pct, '%') },
              { label: 'Diabetes prevalence, age-adjusted', value: formatValue(portfolio.demand.diabetes_prevalence_pct, '%') },
              { label: 'Cancer incidence per 100,000', value: formatValue(portfolio.demand.cancer_incidence_per_100k) },
              { label: 'Respiratory illness consultations', value: formatValue(portfolio.demand.respiratory_illness_pct, '%') },
            ]}
          />
          <p className="text-[11px] leading-relaxed text-slate-500">
            Cardiovascular and cancer figures are crude, not age-standardised.
            Diabetes is age-adjusted for adults aged 20 to 79.
          </p>
        </PortfolioCard>

        <PortfolioCard
          title="Impact and recovery"
          icon={<Activity className="h-4 w-4" aria-hidden="true" />}
          status="Synthetic and scenario-based"
        >
          <p className="text-xs leading-relaxed text-slate-600">
            These recovery indicators are synthetic. Scenario values are potential
            annual estimates, not measured savings or released capacity.
          </p>
          <MetricRows
            rows={[
              { label: 'Emergency patients seen within 4 hours', value: formatValue(portfolio.recovery.ed_4hr_pct, '%') },
              { label: 'Elective wait', value: formatValue(portfolio.recovery.elective_wait_weeks, ' weeks') },
              { label: '30-day readmission rate', value: formatValue(portfolio.recovery.readmission_30d_pct, '%') },
              { label: 'Excess mortality per 100,000 this quarter', value: formatValue(portfolio.recovery.excess_mortality_per_100k) },
            ]}
          />
          <MetricRows
            rows={[
              { label: 'Potential beds-worth capacity', value: numberFormat.format(Math.round(scenario.equivalentBeds)), note: 'If scenario assumptions hold' },
              { label: 'Potential CO₂e avoided', value: `${numberFormat.format(Math.round(scenario.avoidedCo2Tonnes))} t/year`, note: 'Only if capacity is not refilled' },
              { label: 'Potential waste avoided', value: `${numberFormat.format(Math.round(scenario.avoidedWasteTonnes))} t/year`, note: 'Modelled from bed-days' },
            ]}
          />
          <p className="text-[11px] leading-relaxed text-slate-500">
            Scenario inputs: 2025 ICU forecast, 85% general-bed occupancy, a 0.5-day shorter
            stay, and a 12.5% readmission target.
          </p>
        </PortfolioCard>
      </div>
    </section>
  )
}

function ContextCounts({
  title,
  counts,
}: {
  title: string
  counts: Record<string, number>
}) {
  return (
    <div className="rounded-md bg-slate-100 p-2.5">
      <h4 className="text-[11px] font-semibold text-slate-700">{title}</h4>
      <dl className="mt-1.5 space-y-1">
        {Object.entries(counts).map(([label, count]) => (
          <div key={label} className="flex justify-between gap-2 text-[10px] leading-snug">
            <dt className="text-slate-600">{label}</dt>
            <dd className="shrink-0 font-medium tabular-nums text-slate-800">{count}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
