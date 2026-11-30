import { ArrowUpRight, CheckCircle2, ClipboardCheck, MapPin } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ExecutiveFindingComparison } from '@/components/overview/ExecutiveFindingComparison'
import { useCompactViewport } from '@/lib/useCompactViewport'
import { cn } from '@/lib/utils'
import {
  getBoardRecommendationV3,
  getExecutiveComparisonRows,
  getExecutiveFindingsV3,
  getPandemicPhaseComparison,
} from '@/services/healthcapApi'
import type { WhoRegion } from '@/types/healthcap'

interface ExecutiveSectionProps {
  selectedRegion: WhoRegion | 'ALL'
}

export function ExecutiveSection({ selectedRegion }: ExecutiveSectionProps) {
  const compactViewport = useCompactViewport()
  const findings = getExecutiveFindingsV3()
  const recommendation = getBoardRecommendationV3(selectedRegion)
  const phaseComparison = getPandemicPhaseComparison(selectedRegion)
  const phaseSeries = [
    { key: 'prePandemic', label: 'Before COVID', period: '2018 Q1 to 2020 Q1', color: '#737373' },
    { key: 'acutePandemic', label: 'COVID peak', period: '2020 Q2 to 2021 Q3', color: '#dc2626' },
    { key: 'recovery', label: 'Recovery', period: '2021 Q4 to 2022 Q4', color: '#d97706' },
    { key: 'postPandemic', label: 'After COVID', period: '2023 Q1 to 2024 Q4', color: '#15803d' },
  ] as const
  return (
    <section id="executive-findings" className="motion-reveal space-y-5">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Key findings for health leaders
          </h2>
          <p className="max-w-3xl text-sm text-slate-600">
            {selectedRegion === 'ALL'
              ? 'Compare WHO regions to find where patient access, hospital capacity, staffing, or essential supplies may need closer review.'
              : `Compare countries in ${selectedRegion} to find where patient access, hospital capacity, staffing, or essential supplies may need closer review.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <a
            href="#detailed-analysis"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
          >
            View the data <ArrowUpRight className="h-3.5 w-3.5 rotate-90" />
          </a>
          <a
            href="#actionable-insights"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
          >
            See suggested actions <ArrowUpRight className="h-3.5 w-3.5 rotate-90" />
          </a>
        </div>
      </div>

      <Card className="white-panel border-white border-l-4 border-l-black bg-white">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-black text-white">
              <ClipboardCheck className="h-4 w-4" />
            </span>
            <Badge variant="default">Decision context</Badge>
            {selectedRegion !== 'ALL' && (
              <Badge variant="neutral" className="gap-1">
                <MapPin className="h-3 w-3 text-teal-700" />
                {selectedRegion}
              </Badge>
            )}
          </div>
          <CardTitle className="pt-1 text-base leading-snug text-slate-900 sm:text-lg">
            {selectedRegion === 'ALL'
              ? 'Use these comparisons to identify where local review could help protect access to care, capacity, and essential supplies.'
              : `Use these ${selectedRegion} comparisons to identify where local review could help protect access to care, capacity, and essential supplies.`}
          </CardTitle>
        </CardHeader>
        {recommendation.regionalAction && (
          <CardContent className="pt-1">
            <div className="rounded-lg border border-teal-200/80 bg-white/95 p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-teal-800">
                  {recommendation.regionalAction.region} at a glance
                  <span className="ml-1 font-normal text-slate-600">
                    ({recommendation.regionalAction.countries} countries,{' '}
                    {recommendation.regionalAction.health_regions} local health regions)
                  </span>
                </span>
              </div>
              <div className="mb-3 grid gap-2 sm:grid-cols-3">
                <div className="rounded-md bg-slate-50 p-2.5">
                  <div className="text-[10px] text-slate-500">Health regions under pressure</div>
                  <div className="pt-1 text-sm font-semibold tabular-nums text-slate-900">
                    {recommendation.regionalAction.share_under_strain_pct.toFixed(0)}%
                  </div>
                  <div className="text-[10px] leading-snug text-slate-500">
                    Local areas flagged for high pressure
                  </div>
                </div>
                <div className="rounded-md bg-slate-50 p-2.5">
                  <div className="text-[10px] text-slate-500">Waiting-time recovery</div>
                  <div className="pt-1 text-sm font-semibold tabular-nums text-slate-900">
                    {recommendation.regionalAction.backlog_reversed_pct.toFixed(0)}%
                  </div>
                  <div className="text-[10px] leading-snug text-slate-500">
                    Of the pandemic rise in waits has been reversed
                  </div>
                </div>
                <div className="rounded-md bg-slate-50 p-2.5">
                  <div className="text-[10px] text-slate-500">Possible extra capacity</div>
                  <div className="pt-1 text-sm font-semibold tabular-nums text-teal-800">
                    {recommendation.regionalAction.beds_freed.toLocaleString()}
                  </div>
                  <div className="text-[10px] leading-snug text-slate-500">
                    Beds’ worth per year in the improvement scenario
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <span>
                  Option to review locally: {recommendation.regionalNote}
                </span>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* 5 Key Findings */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {findings.map((item, idx) => {
          const isPandemicShock = item.id === 'shock'
          const comparisonRows = getExecutiveComparisonRows(item.id, selectedRegion)

          return (
            <Card
              key={item.id}
              className={cn(
                'white-panel flex flex-col justify-between border-t-2 border-t-slate-400 bg-white',
                (idx === findings.length - 1 || isPandemicShock) && 'lg:col-span-2',
              )}
            >
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                    {idx + 1}. {item.area}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(isPandemicShock || item.id === 'backlog') && (
                      <Badge variant="neutral">
                        {selectedRegion === 'ALL' ? 'Global' : selectedRegion}
                      </Badge>
                    )}
                    <Badge variant="neutral">{item.end_user} decisions</Badge>
                  </div>
                </div>
                <CardTitle className="pt-1 text-base leading-snug text-slate-900">
                  {isPandemicShock
                    ? selectedRegion === 'ALL'
                      ? 'ICU occupancy by WHO region across the pandemic phases'
                      : `ICU occupancy across ${selectedRegion} countries by pandemic phase`
                    : item.id === 'backlog'
                      ? `Elective waits by pandemic phase across ${selectedRegion === 'ALL' ? 'WHO regions' : `${selectedRegion} countries`}`
                      : item.id === 'resources'
                        ? `Workforce pressures across ${selectedRegion === 'ALL' ? 'WHO regions' : `${selectedRegion} countries`}`
                        : item.id === 'supplies'
                          ? `Procurement and capacity scenario across ${selectedRegion === 'ALL' ? 'WHO regions' : `${selectedRegion} countries`}`
                          : item.id === 'disease'
                            ? 'Recorded cardiovascular change by WHO region, 2018-2024'
                    : item.headline}
                </CardTitle>
              </CardHeader>
              {isPandemicShock ? (
                <CardContent className="space-y-2 pt-1">
                  <p className="max-w-4xl text-xs leading-relaxed text-slate-600">
                    Compare mean ICU occupancy in each phase. A fall after the acute phase shows
                    improvement; compare post-pandemic levels with the pre-pandemic baseline to
                    see how far systems have recovered.
                  </p>
                  <div
                    className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600"
                    aria-label="Pandemic phases"
                  >
                    {phaseSeries.map((phase) => (
                      <span key={phase.key} className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 rounded-sm"
                          style={{ backgroundColor: phase.color }}
                        />
                        {phase.label}
                      </span>
                    ))}
                  </div>
                  <div
                    className="min-w-0 w-full"
                    style={{ height: Math.max(260, phaseComparison.length * 38) }}
                    role="img"
                    aria-label={`Mean ICU occupancy by pandemic phase for ${
                      selectedRegion === 'ALL' ? 'WHO regions' : `countries in ${selectedRegion}`
                    }`}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={phaseComparison}
                        layout="vertical"
                        margin={{ top: 8, right: 12, bottom: 8, left: 4 }}
                        barCategoryGap="24%"
                      >
                        <CartesianGrid stroke="#e5e7eb" horizontal={false} />
                        <XAxis
                          type="number"
                          domain={[0, 100]}
                          tickFormatter={(value: number) => `${value}%`}
                          tick={{ fontSize: 10, fill: '#52525b' }}
                          axisLine={{ stroke: '#d4d4d8' }}
                          tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="label"
                          width={compactViewport ? 104 : 155}
                          tickFormatter={
                            compactViewport
                              ? (value: string) =>
                                  value.length > 13 ? `${value.slice(0, 12)}…` : value
                              : undefined
                          }
                          interval={0}
                          tick={{ fontSize: 10, fill: '#3f3f46' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          formatter={(value, name) => [
                            `${Number(value).toFixed(1)}%`,
                            String(name),
                          ]}
                          contentStyle={{
                            borderRadius: '0.5rem',
                            borderColor: '#d4d4d8',
                            backgroundColor: '#ffffff',
                            color: '#18181b',
                            fontSize: '12px',
                          }}
                        />
                        {phaseSeries.map((phase) => (
                          <Bar
                            key={phase.key}
                            dataKey={phase.key}
                            name={phase.label}
                            fill={phase.color}
                            maxBarSize={10}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              ) : (
                <CardContent className="pt-1">
                  <ExecutiveFindingComparison
                    finding={item}
                    rows={comparisonRows}
                    selectedRegion={selectedRegion}
                  />
                </CardContent>
              )}
            </Card>
          )
        })}
      </div>
    </section>
  )
}
