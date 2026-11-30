import { useState } from 'react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { CHART_THEME, getRelativePerformanceColor } from '@/lib/chartTheme'
import {
  DRIVER_LABELS,
  INDICATOR_META,
  getCapacitySeries,
  getStrainBreakdown,
} from '@/services/healthcapApi'
import type { AnalysisScope, CapacityIndicator } from '@/types/healthcap'

interface CapacityPanelProps {
  scope: AnalysisScope
  scopeLabel: string
}

const INDICATORS: CapacityIndicator[] = [
  'elective_wait_weeks',
  'ed_4hr_pct',
  'icu_occupancy_pct',
]

const STRAIN_BADGE = {
  'Under strain': 'danger',
  Stretched: 'warning',
  Resilient: 'success',
} as const

export function CapacityPanel({ scope, scopeLabel }: CapacityPanelProps) {
  const [indicator, setIndicator] = useState<CapacityIndicator>('elective_wait_weeks')
  const series = getCapacitySeries(scope, indicator)
  const strain = getStrainBreakdown(scope)

  const meta = INDICATOR_META[indicator]
  const baselineValues = series
    .filter((point) => point.actual !== null && point.year_quarter <= '2020 Q1')
    .map((point) => point.actual as number)
  const baseline =
    baselineValues.length > 0
      ? baselineValues.reduce((sum, value) => sum + value, 0) / baselineValues.length
      : 0

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-slate-100 bg-slate-50/50">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="default">Forecast outlook</Badge>
              <span className="text-xs text-slate-500">{scopeLabel}</span>
            </div>
            <CardTitle className="pt-1.5 text-lg">
              Forecasts and recent hospital trends
            </CardTitle>
            <CardDescription>
              This chart shows how hospitals performed each quarter from 2018 to 2024, with
              colour-coded bands for different pandemic periods. The dashed line shows this
              prototype's 2025 forecast, with a shaded range showing the model's 80% interval.
            </CardDescription>
          </div>

          <div
            role="tablist"
            aria-label="Capacity indicator"
            className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1"
          >
            {INDICATORS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={indicator === key}
                onClick={() => setIndicator(key)}
                className={cn(
                  'min-h-9 shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                  indicator === key
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                {INDICATOR_META[key].shortLabel}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="grid grid-cols-1 gap-6 pt-5 lg:grid-cols-12">
        {/* Left: Time-series + Forecast Chart */}
        <div className="min-w-0 lg:col-span-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{meta.label}</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-slate-800" /> Actual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-teal-700" />{' '}
                2025 Forecast
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-3 rounded-xs bg-teal-600/20" /> 80% interval
              </span>
            </div>
          </div>

          <div className="h-64 min-w-0 w-full sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={series} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME.grid} vertical={false} />
                <ReferenceArea
                  x1="2018 Q1"
                  x2="2020 Q1"
                  fill={CHART_THEME.phases.prePandemic}
                  fillOpacity={0.8}
                />
                <ReferenceArea
                  x1="2020 Q2"
                  x2="2021 Q3"
                  fill={CHART_THEME.phases.acute}
                  fillOpacity={0.75}
                />
                <ReferenceArea
                  x1="2021 Q4"
                  x2="2022 Q4"
                  fill={CHART_THEME.phases.recovery}
                  fillOpacity={0.75}
                />
                <ReferenceArea
                  x1="2023 Q1"
                  x2="2024 Q4"
                  fill={CHART_THEME.phases.postPandemic}
                  fillOpacity={0.8}
                />
                <ReferenceArea
                  x1="2024 Q4"
                  x2="2025 Q4"
                  fill={CHART_THEME.phases.forecast}
                  fillOpacity={0.8}
                />
                <XAxis
                  dataKey="year_quarter"
                  tick={{ fontSize: 11, fill: CHART_THEME.label }}
                  interval={3}
                  axisLine={{ stroke: CHART_THEME.axis }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: CHART_THEME.label }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                  domain={['auto', 'auto']}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '0.5rem',
                    borderColor: CHART_THEME.tooltipBorder,
                    backgroundColor: CHART_THEME.tooltipBackground,
                    color: '#f1f5f2',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => {
                    if (Array.isArray(value)) {
                      return [`${value[0]} – ${value[1]} ${meta.unit}`, '80% interval']
                    }
                    if (value === null || value === undefined) return ['—', String(name)]
                    const label = name === 'actual' ? 'Actual' : 'Forecast'
                    return [`${value} ${meta.unit}`, label]
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="intervalRange"
                  stroke="none"
                  fill={CHART_THEME.forecast}
                  fillOpacity={0.16}
                  connectNulls={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  stroke={CHART_THEME.actual}
                  strokeWidth={2.2}
                  dot={(props) => {
                    const { cx, cy, payload } = props
                    if (
                      typeof cx !== 'number' ||
                      typeof cy !== 'number' ||
                      typeof payload?.actual !== 'number'
                    ) {
                      return null
                    }

                    return (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={2.5}
                        fill={getRelativePerformanceColor(
                          payload.actual,
                          baseline,
                          meta.betterDirection,
                        )}
                        stroke="#080808"
                        strokeWidth={1}
                      />
                    )
                  }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="forecast"
                  stroke={CHART_THEME.forecast}
                  strokeWidth={2.2}
                  strokeDasharray="5 4"
                  dot={(props) => {
                    const { cx, cy, payload } = props
                    if (
                      typeof cx !== 'number' ||
                      typeof cy !== 'number' ||
                      typeof payload?.forecast !== 'number'
                    ) {
                      return null
                    }

                    return (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={3}
                        fill={getRelativePerformanceColor(
                          payload.forecast,
                          baseline,
                          meta.betterDirection,
                        )}
                        stroke="#080808"
                        strokeWidth={1}
                      />
                    )
                  }}
                  connectNulls={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-slate-300" /> Pre-Pandemic
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-200" /> Acute
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-200" /> Recovery
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-200" /> Post-Pandemic
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-teal-200" /> 2025 Forecast
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: CHART_THEME.status.improving }}
              />
              Better than baseline
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: CHART_THEME.status.nearBaseline }}
              />
              Within 5% of baseline
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: CHART_THEME.status.worsening }}
              />
              Worse than baseline
            </span>
          </div>
        </div>

        {/* Right: Regional Strain Breakdown */}
        <div className="flex min-w-0 flex-col justify-between gap-4 border-t border-slate-100 pt-4 lg:col-span-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Pressure signals by area (2024)
              </span>
              <span className="text-xs font-semibold text-slate-800 tabular-nums">
                Score {strain.weightedScore} / 100
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 min-[400px]:grid-cols-3">
              {(['Under strain', 'Stretched', 'Resilient'] as const).map((grp) => (
                <div
                  key={grp}
                  className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 text-center"
                >
                  <Badge variant={STRAIN_BADGE[grp]} className="mb-1 text-[10px]">
                    {grp}
                  </Badge>
                  <div className="text-lg font-bold text-slate-900 tabular-nums">
                    {strain.counts[grp]}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {strain.populationMillions[grp]}M pop
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-700">
              Most pressured regions ({scopeLabel})
            </div>
            <div className="space-y-1.5">
              {strain.topRegions.slice(0, 5).map((reg) => (
                <div
                  key={reg.system_id}
                  className="flex items-center justify-between gap-2 rounded-md border border-slate-100 bg-slate-50/60 px-2.5 py-1.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-800">
                      {reg.system_code} · {reg.country_name}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      Driver: {DRIVER_LABELS[reg.main_driver] ?? reg.main_driver}
                    </div>
                  </div>
                  <Badge variant={STRAIN_BADGE[reg.strain_group]} className="shrink-0 tabular-nums">
                    {reg.strain_score.toFixed(1)}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
