import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CHART_THEME } from '@/lib/chartTheme'
import { getCapacitySeries, getSupplyBase, SUPPLY_CONFIG } from '@/services/healthcapApi'
import type { AnalysisScope, CapacityIndicator } from '@/types/healthcap'

interface QuarterlyResourceOutlookProps {
  scope: AnalysisScope
  scopeLabel: string
}

interface OutlookRow {
  quarter: string
  isForecast: boolean
  electiveWait: number | null
  electiveInterval: [number, number] | null
  edAccess: number | null
  edInterval: [number, number] | null
  icuOccupancy: number | null
  icuInterval: [number, number] | null
  estimatedUnits: number | null
  estimatedUnitsRange: [number, number] | null
}

const OUTLOOK_INDICATORS: CapacityIndicator[] = [
  'elective_wait_weeks',
  'ed_4hr_pct',
  'icu_occupancy_pct',
]

const COMPACT_FORMAT = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

const VALUE_FORMAT = new Intl.NumberFormat('en', {
  maximumFractionDigits: 1,
})

function buildOutlook(scope: AnalysisScope): OutlookRow[] {
  const seriesByIndicator = Object.fromEntries(
    OUTLOOK_INDICATORS.map((indicator) => [
      indicator,
      getCapacitySeries(scope, indicator),
    ]),
  ) as Record<CapacityIndicator, ReturnType<typeof getCapacitySeries>>
  const quarterSet = new Set(
    seriesByIndicator.icu_occupancy_pct
      .filter((point) => point.year_quarter.startsWith('2024') || point.year_quarter.startsWith('2025'))
      .map((point) => point.year_quarter),
  )
  const supplyBase = getSupplyBase(scope)

  return [...quarterSet].sort().map((quarter) => {
    const values = OUTLOOK_INDICATORS.map((indicator) => {
      const point = seriesByIndicator[indicator].find((item) => item.year_quarter === quarter)
      return point
        ? {
            value: point.forecast ?? point.actual,
            interval: point.intervalRange,
            isForecast: point.forecast !== null && point.actual === null,
          }
        : { value: null, interval: null, isForecast: false }
    })
    const [elective, ed, icu] = values
    const estimateUnits = (occupancy: number) => {
      const generalBedDays =
        supplyBase.total_beds *
        (1 - SUPPLY_CONFIG.ICU_SHARE_OF_BEDS) *
        SUPPLY_CONFIG.DAYS_PER_QUARTER *
        SUPPLY_CONFIG.GENERAL_OCCUPANCY
      const icuBedDays =
        supplyBase.total_beds *
        SUPPLY_CONFIG.ICU_SHARE_OF_BEDS *
        SUPPLY_CONFIG.DAYS_PER_QUARTER *
        (occupancy / 100)
      return (generalBedDays + icuBedDays) * SUPPLY_CONFIG.CONSUMABLE_UNITS_PER_BED_DAY
    }

    const icuValue = icu.value
    const icuRange = icu.interval
    const unitsRange =
      icuValue !== null && icuRange
        ? [
            estimateUnits(icuRange[0]),
            estimateUnits(icuRange[1]),
          ] as [number, number]
        : null

    return {
      quarter,
      isForecast: values.some((value) => value.isForecast),
      electiveWait: elective.value,
      electiveInterval: elective.interval,
      edAccess: ed.value,
      edInterval: ed.interval,
      icuOccupancy: icuValue,
      icuInterval: icuRange,
      estimatedUnits: icuValue === null ? null : estimateUnits(icuValue),
      estimatedUnitsRange: unitsRange,
    }
  })
}

function formatValue(value: number | null, suffix = '') {
  return value === null ? 'Not available' : `${VALUE_FORMAT.format(value)}${suffix}`
}

function formatRange(range: [number, number] | null, suffix = '') {
  return range
    ? `${VALUE_FORMAT.format(range[0])}-${VALUE_FORMAT.format(range[1])}${suffix}`
    : 'Not available'
}

export function QuarterlyResourceOutlook({
  scope,
  scopeLabel,
}: QuarterlyResourceOutlookProps) {
  const rows = buildOutlook(scope)
  const supplyBase = getSupplyBase(scope)
  const forecastRows = rows.filter((row) => row.isForecast)
  const hasForecast = forecastRows.length > 0

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-slate-100 bg-slate-50/50">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Quarterly resource outlook</CardTitle>
          <Badge variant={hasForecast ? 'warning' : 'neutral'}>
            {hasForecast ? 'Existing 2025 forecast' : 'Historical data only'}
          </Badge>
        </div>
        <CardDescription>
          {scopeLabel}: hospital pressure and estimated consumable demand by quarter.
          Staffing, spending, disease measures, and real stock are not forecast here.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <p className="rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
            The 2025 projection was built from synthetic data through 2024. It is an example of
            quarterly planning, not a current forecast.
          </p>
          <p className="rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700">
            Supply quantities are modelled from bed-days, assumed 85% general-bed occupancy,
            and assumed use per bed-day. Their range reflects ICU forecast uncertainty only.
            They do not predict facility stock or stockouts.
          </p>
        </div>

        {rows.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-teal-700" aria-hidden="true" />
                Estimated consumable demand
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-0.5 w-4 bg-slate-700" aria-hidden="true" />
                Historical / forecast centre
              </span>
              <span>Shaded range: 80% forecast interval, where available</span>
            </div>

            {supplyBase.total_beds > 0 && (
              <div
                className="h-56 min-w-0 w-full sm:h-64"
                role="img"
                aria-label="Estimated consumable demand by quarter"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={rows} margin={{ top: 10, right: 12, left: 8, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_THEME.grid} vertical={false} />
                    <XAxis
                      dataKey="quarter"
                      tick={{ fontSize: 11, fill: CHART_THEME.label }}
                      axisLine={{ stroke: CHART_THEME.axis }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(value: number) => COMPACT_FORMAT.format(value)}
                      tick={{ fontSize: 11, fill: CHART_THEME.label }}
                      axisLine={false}
                      tickLine={false}
                      width={52}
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
                          return [
                            `${COMPACT_FORMAT.format(value[0])}-${COMPACT_FORMAT.format(value[1])} units`,
                            'Modelled range',
                          ]
                        }
                        if (typeof value !== 'number') return ['Not available', String(name)]
                        return [
                          `${COMPACT_FORMAT.format(value)} units`,
                          name === 'estimatedUnits' ? 'Estimated demand' : String(name),
                        ]
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="estimatedUnitsRange"
                      stroke="none"
                      fill={CHART_THEME.forecast}
                      fillOpacity={0.16}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="estimatedUnits"
                      stroke={CHART_THEME.actual}
                      strokeWidth={2.2}
                      dot={{ r: 3, fill: CHART_THEME.actual }}
                      connectNulls={false}
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}

            <div
              className="overflow-x-auto rounded-lg border border-slate-200"
              role="region"
              aria-label="Quarterly resource outlook table"
              tabIndex={0}
            >
              <table className="w-full min-w-[58rem] text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Quarter</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Elective wait</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">ED within 4 hours</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">ICU occupancy</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Estimated consumable demand</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {rows.map((row) => (
                    <tr key={row.quarter} className={row.isForecast ? 'bg-teal-50/40' : 'bg-white'}>
                      <th scope="row" className="whitespace-nowrap px-3 py-2.5 font-semibold text-slate-900">
                        {row.quarter}
                        {row.isForecast && (
                          <span className="ml-1.5 font-normal text-teal-800">Forecast</span>
                        )}
                      </th>
                      <td className="px-3 py-2.5">
                        {formatValue(row.electiveWait, ' weeks')}
                        {row.isForecast && row.electiveInterval && (
                          <span className="block text-[10px] text-slate-500">
                            80% range {formatRange(row.electiveInterval)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {formatValue(row.edAccess, '%')}
                        {row.isForecast && row.edInterval && (
                          <span className="block text-[10px] text-slate-500">
                            80% range {formatRange(row.edInterval, '%')}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {formatValue(row.icuOccupancy, '%')}
                        {row.isForecast && row.icuInterval && (
                          <span className="block text-[10px] text-slate-500">
                            80% range {formatRange(row.icuInterval, '%')}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {row.estimatedUnits === null
                          ? 'Not available'
                          : `${COMPACT_FORMAT.format(row.estimatedUnits)} units`}
                        {row.isForecast && row.estimatedUnitsRange && (
                          <span className="block text-[10px] text-slate-500">
                            Modelled range {COMPACT_FORMAT.format(row.estimatedUnitsRange[0])}-
                            {COMPACT_FORMAT.format(row.estimatedUnitsRange[1])} units
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
            No quarterly hospital forecast is available for this scope.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
