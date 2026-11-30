import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CHART_THEME } from '@/lib/chartTheme'
import {
  SUPPLY_CONFIG,
  calculateEnvironmentalScenario,
  getProcurementAnalysis,
} from '@/services/healthcapApi'
import type { AnalysisScope } from '@/types/healthcap'

interface SupplyPanelProps {
  scope: AnalysisScope
  scopeLabel: string
}

export function SupplyPanel({ scope, scopeLabel }: SupplyPanelProps) {
  const proc = getProcurementAnalysis(scope)
  const supply = calculateEnvironmentalScenario(scope, {
    occupancy: SUPPLY_CONFIG.GENERAL_OCCUPANCY,
    losCutDays: 0,
    readmissionTargetPct: 100,
  })

  const bedMixData = [
    {
      name: 'General & Acute',
      bedDaysM: Number((supply.generalBedDays / 1e6).toFixed(1)),
      color: CHART_THEME.forecast,
    },
    {
      name: 'Intensive Care (ICU)',
      bedDaysM: Number((supply.icuBedDays / 1e6).toFixed(1)),
      color: CHART_THEME.secondary,
    },
  ]

  const coveredPct = Number((100 - proc.shortfallPctOfUse).toFixed(2))

  return (
    <Card className="flex flex-col justify-between overflow-hidden">
      <CardHeader className="border-b border-slate-100 bg-slate-50/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="default">2. Supply Availability</Badge>
          <span className="text-xs text-slate-500">{scopeLabel}</span>
        </div>
        <CardTitle className="pt-1 text-lg">
          Modelled Supply Needs in 2025
        </CardTitle>
        <CardDescription>
          Synthetic supply estimates use projected bed-days and assumed consumables per bed-day.
          They do not use item-level inventory or purchasing data.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
            <div className="text-xs text-slate-500">Total hospital beds</div>
            <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {supply.totalBeds.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500">
              {(supply.totalBedDays / 1e6).toFixed(1)}M total bed-days expected in 2025
            </div>
          </div>

          <div className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
            <div className="text-xs text-slate-500">Supplies needed (2025)</div>
            <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {(supply.consumableUnits / 1e9).toFixed(2)}B
            </div>
            <div className="text-[11px] text-slate-500">single-use medical items</div>
          </div>

          <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/50 p-3">
            <div className="text-xs text-emerald-800">Modelled demand covered</div>
            <div className="mt-0.5 text-xl font-bold text-emerald-950 tabular-nums">
              {coveredPct}%
            </div>
            <div className="text-[11px] text-emerald-700">
              estimated shortfall: {proc.shortfallPctOfUse}% of modelled use
            </div>
          </div>

          <div className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
            <div className="text-xs text-slate-500">Regions with modelled shortfall</div>
            <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
              {proc.stockoutRegionsForecast} / {proc.totalRegions}
            </div>
            <div className="text-[11px] text-slate-500">synthetic 2024 backtest</div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-2 text-xs font-medium text-slate-700">
            Where the Bed Activity Comes From (Million Bed-Days in 2025)
          </div>
          <div className="h-44 min-w-0 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={bedMixData}
                layout="vertical"
                margin={{ top: 4, right: 18, left: 10, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={CHART_THEME.grid}
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: CHART_THEME.label }}
                  axisLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={122}
                  tick={{ fontSize: 11, fill: CHART_THEME.text }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v) => [`${v}M bed-days`, '2025 Forecast']}
                  contentStyle={{
                    borderRadius: '0.5rem',
                    borderColor: CHART_THEME.tooltipBorder,
                    backgroundColor: CHART_THEME.tooltipBackground,
                    color: '#f1f5f2',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="bedDaysM" radius={[0, 6, 6, 0]} barSize={26}>
                  {bedMixData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
