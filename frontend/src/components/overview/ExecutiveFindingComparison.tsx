import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { V3Finding, WhoRegion } from '@/types/healthcap'
import type { ExecutiveComparisonRow } from '@/types/healthcap'
import { useCompactViewport } from '@/lib/useCompactViewport'

interface ExecutiveFindingComparisonProps {
  finding: V3Finding
  rows: ExecutiveComparisonRow[]
  selectedRegion: WhoRegion | 'ALL'
}

const PHASES = [
  { key: 'prePandemic', label: 'Before COVID', period: '2018 Q1 to 2020 Q1', color: '#737373' },
  { key: 'acutePandemic', label: 'COVID peak', period: '2020 Q2 to 2021 Q3', color: '#dc2626' },
  { key: 'recovery', label: 'Recovery', period: '2021 Q4 to 2022 Q4', color: '#d97706' },
  { key: 'postPandemic', label: 'After COVID', period: '2023 Q1 to 2024 Q4', color: '#15803d' },
] as const

const chartTooltipStyle = {
  borderRadius: '0.5rem',
  borderColor: '#d4d4d8',
  backgroundColor: '#ffffff',
  color: '#18181b',
  fontSize: '12px',
}

function PhaseChart({
  rows,
  title,
  unit,
}: {
  rows: ExecutiveComparisonRow[]
  title: string
  unit: string
}) {
  const compactViewport = useCompactViewport()

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
        {PHASES.map((phase) => (
          <span key={phase.key} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: phase.color }} />
            <span>
              <strong className="font-medium text-slate-700">{phase.label}</strong>
              <span className="ml-1 text-slate-500">({phase.period})</span>
            </span>
          </span>
        ))}
      </div>
      <div
        className="min-w-0 w-full"
        style={{ height: Math.max(260, rows.length * 38) }}
        role="img"
        aria-label={title}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ top: 8, right: 12, bottom: 8, left: 4 }}
            barCategoryGap="24%"
          >
            <CartesianGrid stroke="#e5e7eb" horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={(value: number) => `${value} ${unit}`}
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
                  ? (value: string) => (value.length > 13 ? `${value.slice(0, 12)}…` : value)
                  : undefined
              }
              interval={0}
              tick={{ fontSize: 10, fill: '#3f3f46' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value, name) => [`${Number(value).toFixed(1)} ${unit}`, String(name)]}
              contentStyle={chartTooltipStyle}
            />
            {PHASES.map((phase) => (
              <Bar
                key={phase.key}
                dataKey={phase.key}
                name={`${phase.label} (${phase.period})`}
                fill={phase.color}
                maxBarSize={10}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function ExecutiveFindingComparison({
  finding,
  rows,
  selectedRegion,
}: ExecutiveFindingComparisonProps) {
  const isGlobal = selectedRegion === 'ALL'
  const scopeName = isGlobal ? 'WHO regions' : `countries in ${selectedRegion}`

  if (finding.id === 'backlog') {
    const largestRemainingGap = rows
      .map((row) => ({
        label: row.label,
        gap:
          row.postPandemic !== null && row.prePandemic !== null
            ? row.postPandemic - row.prePandemic
            : null,
      }))
      .filter((row): row is { label: string; gap: number } => row.gap !== null)
      .sort((a, b) => b.gap - a.gap)[0]

    return (
      <div className="space-y-3">
        <p className="max-w-4xl text-xs leading-relaxed text-slate-600">
          Each bar shows the average number of weeks patients waited for planned care. Longer bars
          mean longer waits. Compare the latest period with before COVID to see whether access has
          returned to its earlier level.
        </p>
        <PhaseChart
          rows={rows}
          title={`Elective waiting times by pandemic phase for ${scopeName}`}
          unit="weeks"
        />
        {largestRemainingGap && (
          <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
            {largestRemainingGap.gap > 0 ? (
              <>
                Biggest wait still to address:{' '}
                <strong className="tabular-nums text-slate-900">{largestRemainingGap.label}</strong>
                {' '}patients waited {largestRemainingGap.gap.toFixed(1)} weeks longer than before COVID.
              </>
            ) : (
              'All areas are at or below their average waiting time from before COVID.'
            )}
          </div>
        )}
        <p className="text-[11px] leading-relaxed text-slate-500">
          These are average waits, not the number of people waiting. Use local waiting-list counts
          and patient safety data before moving staff or operating capacity.
        </p>
      </div>
    )
  }

  if (finding.id === 'resources') {
    return (
      <div className="space-y-3">
        <p className="max-w-4xl text-xs leading-relaxed text-slate-600">
          This comparison helps identify where to investigate recruitment, retention, or staff
          wellbeing support. A higher vacancy rate means more funded posts are unfilled. A higher
          burnout score means greater reported staff pressure.
        </p>
        <div
          className="max-h-[34rem] overflow-auto rounded-lg border border-slate-200"
          role="region"
          aria-label="Workforce comparison table"
          tabIndex={0}
        >
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="sticky top-0 bg-slate-100 text-slate-600">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">{isGlobal ? 'WHO region' : 'Country'}</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Unfilled posts</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Burnout score</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Regions flagged</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.label} className="text-slate-700">
                  <th scope="row" className="px-3 py-2 font-medium text-slate-800">{row.label}</th>
                  <td className="px-3 py-2 text-right tabular-nums">{row.vacancyRatePct?.toFixed(1) ?? 'N/A'}{row.vacancyRatePct !== undefined ? '%' : ''}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.burnoutIndex?.toFixed(1) ?? 'N/A'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.underStrainPct?.toFixed(1) ?? 'N/A'}{row.underStrainPct !== undefined ? '%' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">
          “Regions flagged” is the share of local health regions showing high pressure across
          staffing and patient-flow measures. It points to where leaders should investigate, not how
          many staff to assign.
        </p>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Each country value averages its health regions. A WHO-region value gives each country
          equal weight. The data does not show staff numbers, pay, or recruitment costs, so it
          cannot set a hiring budget.
        </p>
      </div>
    )
  }

  if (finding.id === 'supplies') {
    return (
      <div className="space-y-3">
        <p className="max-w-4xl text-xs leading-relaxed text-slate-600">
          The bars estimate how much more was ordered than used. The green bar shows the estimate
          using forecast-based orders. A shorter green bar suggests less purchasing beyond need,
          but orders must still be checked for shortages.
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-neutral-500" />
            Previous ordering approach
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-green-700" />
            Forecast-based ordering
          </span>
        </div>
        <div
          className="min-w-0 w-full"
          style={{ height: Math.max(260, rows.length * 38) }}
          role="img"
          aria-label={`Estimated procurement excess by ${scopeName}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 8, right: 12, bottom: 8, left: 4 }}
              barCategoryGap="28%"
            >
              <CartesianGrid stroke="#e5e7eb" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(value: number) => `${value}%`}
                tick={{ fontSize: 10, fill: '#52525b' }}
                axisLine={{ stroke: '#d4d4d8' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={155}
                interval={0}
                tick={{ fontSize: 10, fill: '#3f3f46' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value, name) => [`${Number(value).toFixed(1)}% of use`, String(name)]}
                contentStyle={chartTooltipStyle}
              />
              <Bar
                dataKey="procurementExcessPct"
                name="Previous approach, ordered but unused"
                fill="#737373"
                maxBarSize={10}
              />
              <Bar
                dataKey="forecastExcessPct"
                name="Forecast-based approach, ordered but unused"
                fill="#15803d"
                maxBarSize={10}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Regions with a possible supply shortfall</div>
            <div className="pt-1 text-sm font-semibold tabular-nums text-slate-900">
              {rows.reduce((sum, row) => sum + (row.forecastStockoutRegions ?? 0), 0)} /{' '}
              {rows.reduce((sum, row) => sum + (row.supplyRegions ?? 0), 0)}
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Beds’ worth of capacity freed each year</div>
            <div className="pt-1 text-sm font-semibold tabular-nums text-slate-900">
              {Math.round(rows.reduce((sum, row) => sum + (row.bedsFreed ?? 0), 0)).toLocaleString()}
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Climate pollution avoided if beds stay unused</div>
            <div className="pt-1 text-sm font-semibold tabular-nums text-slate-900">
              {Math.round(rows.reduce((sum, row) => sum + (row.co2AvoidedTonnes ?? 0), 0)).toLocaleString()} tonnes CO₂e
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-[11px] text-slate-500">Clinical waste avoided if beds stay unused</div>
            <div className="pt-1 text-sm font-semibold tabular-nums text-slate-900">
              {Math.round(rows.reduce((sum, row) => sum + (row.wasteAvoidedTonnes ?? 0), 0)).toLocaleString()} tonnes
            </div>
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">
          These are estimates, not guaranteed savings. They assume patients stay half a day less and
          fewer return within 30 days. The pollution and waste savings only happen if the freed
          capacity is not used for other care. Check actual purchasing and waste records first.
        </p>
      </div>
    )
  }

  if (finding.id === 'disease') {
    const diseaseRows = isGlobal
      ? Object.entries(finding.by_region).map(([label, value]) => ({ label, value }))
      : [{ label: selectedRegion, value: finding.by_region[selectedRegion] }]
    const maxValue = Math.max(...diseaseRows.map((row) => Math.abs(row.value)), 0.01)

    return (
      <div className="space-y-3">
        <p className="text-xs leading-relaxed text-slate-600">
          This shows how the recorded heart-disease rate changed. A rise of 0.90 percentage points
          means 0.90 more recorded cases per 100 people, not a 0.90% increase in the rate.
        </p>
        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <div className="text-[11px] font-medium text-slate-600">
            Change in recorded heart-disease rate, 2018 to 2024 (percentage points)
          </div>
          {diseaseRows.map((row) => (
            <div key={row.label} className="grid grid-cols-[minmax(7rem,1fr)_3fr_3rem] items-center gap-3 text-[11px]">
              <span className="truncate text-slate-700">{row.label}</span>
              <span className="h-2 overflow-hidden rounded-full bg-slate-200">
                <span
                  className="block h-full rounded-full bg-teal-700"
                  style={{ width: `${Math.max((Math.abs(row.value) / maxValue) * 100, 4)}%` }}
                />
              </span>
              <span className="text-right font-medium tabular-nums text-slate-800">
                {row.value.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Country-level disease data is not available here, so selecting a WHO region shows that
          region’s figure only. The comparison does not adjust for age or differences in diagnosis
          and reporting. Check local data before changing services.
        </p>
      </div>
    )
  }

  return null
}
