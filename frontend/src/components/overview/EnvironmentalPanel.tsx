import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Leaf, RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CHART_THEME, getRelativePerformanceColor } from '@/lib/chartTheme'
import {
  SUPPLY_CONFIG,
  calculateEnvironmentalScenario,
} from '@/services/healthcapApi'
import type { AnalysisScope } from '@/types/healthcap'

interface EnvironmentalPanelProps {
  scope: AnalysisScope
  scopeLabel: string
}

export function EnvironmentalPanel({ scope, scopeLabel }: EnvironmentalPanelProps) {
  const [occupancy, setOccupancy] = useState<number>(SUPPLY_CONFIG.GENERAL_OCCUPANCY)
  const [losCutDays, setLosCutDays] = useState<number>(0.5)
  const [readmissionTargetPct, setReadmissionTargetPct] = useState<number>(12.5)

  const res = calculateEnvironmentalScenario(scope, {
    occupancy,
    losCutDays,
    readmissionTargetPct,
  })

  const afterCo2K = Math.max((res.co2Tonnes - res.avoidedCo2Tonnes) / 1e3, 0)
  const baseCo2K = res.co2Tonnes / 1e3
  const afterWasteK = Math.max((res.wasteTonnes - res.avoidedWasteTonnes) / 1e3, 0)
  const baseWasteK = res.wasteTonnes / 1e3

  const chartData = [
    {
      metric: 'Carbon (k tCO₂e)',
      Baseline: Number(baseCo2K.toFixed(1)),
      Scenario: Number(afterCo2K.toFixed(1)),
    },
    {
      metric: 'Waste (k tonnes)',
      Baseline: Number(baseWasteK.toFixed(1)),
      Scenario: Number(afterWasteK.toFixed(1)),
    },
  ]

  const resetDefaults = () => {
    setOccupancy(SUPPLY_CONFIG.GENERAL_OCCUPANCY)
    setLosCutDays(0.5)
    setReadmissionTargetPct(12.5)
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-slate-100 bg-slate-50/50">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">
                <Leaf className="h-3 w-3" /> 4. Environmental Impact
              </Badge>
              <span className="text-xs text-slate-500">{scopeLabel}</span>
            </div>
            <CardTitle className="pt-1.5 text-lg">
              Environmental Footprint &amp; "What If" Scenario
            </CardTitle>
            <CardDescription>
              Every hospital bed-day produces carbon emissions and clinical waste. This section
              shows the total environmental cost for 2025, and lets you explore what happens if
              patients go home sooner or fewer come back for unplanned readmissions.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={resetDefaults} className="w-full self-start sm:w-auto">
            <RotateCcw className="h-3.5 w-3.5" /> Reset levers
          </Button>
        </div>
      </CardHeader>

      <CardContent className="grid grid-cols-1 gap-6 pt-5 lg:grid-cols-12">
        {/* Scenario Sliders */}
        <div className="min-w-0 space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 lg:col-span-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Try Different Scenarios
          </div>

          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2 text-xs">
              <label htmlFor="occ-slider" className="min-w-0 font-medium text-slate-700">
                How full are general beds?
              </label>
              <span className="shrink-0 font-semibold text-teal-800 tabular-nums">
                {Math.round(occupancy * 100)}%
              </span>
            </div>
            <input
              id="occ-slider"
              type="range"
              min={0.7}
              max={0.95}
              step={0.01}
              value={occupancy}
              onChange={(e) => setOccupancy(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2 text-xs">
              <label htmlFor="los-slider" className="min-w-0 font-medium text-slate-700">
                Reduce average stay by
              </label>
              <span className="shrink-0 font-semibold text-teal-800 tabular-nums">
                −{losCutDays.toFixed(1)} days
              </span>
            </div>
            <input
              id="los-slider"
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={losCutDays}
              onChange={(e) => setLosCutDays(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2 text-xs">
              <label htmlFor="readmit-slider" className="min-w-0 font-medium text-slate-700">
                Target for patients returning within 30 days
              </label>
              <span className="shrink-0 font-semibold text-teal-800 tabular-nums">
                {readmissionTargetPct.toFixed(1)}%
              </span>
            </div>
            <input
              id="readmit-slider"
              type="range"
              min={8}
              max={16}
              step={0.1}
              value={readmissionTargetPct}
              onChange={(e) => setReadmissionTargetPct(Number(e.target.value))}
              className="w-full accent-teal-700"
            />
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500">
            *Carbon and waste savings assume freed beds are not refilled with new patients.
            If they are refilled, you treat more patients without building new hospitals.
          </p>
        </div>

        {/* KPIs + Before/After Bar Chart */}
        <div className="min-w-0 space-y-5 lg:col-span-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200/80 bg-white p-3">
              <div className="text-xs text-slate-500">Bed-days freed per year</div>
              <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                {(res.freedBedDays / 1e6).toFixed(2)}M
              </div>
              <div className="text-[11px] text-teal-700">
                {res.freedSharePct.toFixed(1)}% of total activity
              </div>
            </div>

            <div className="rounded-lg border border-slate-200/80 bg-white p-3">
              <div className="text-xs text-slate-500">Beds made available</div>
              <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                {Math.round(res.equivalentBeds).toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500">without building anything new</div>
            </div>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
              <div className="text-xs text-emerald-800">CO₂ saved*</div>
              <div className="mt-0.5 text-xl font-bold text-emerald-950 tabular-nums">
                {(res.avoidedCo2Tonnes / 1e3).toFixed(1)}k
              </div>
              <div className="text-[11px] text-emerald-700">
                tCO₂e (of {(res.co2Tonnes / 1e3).toFixed(0)}k)
              </div>
            </div>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
              <div className="text-xs text-emerald-800">Waste saved*</div>
              <div className="mt-0.5 text-xl font-bold text-emerald-950 tabular-nums">
                {(res.avoidedWasteTonnes / 1e3).toFixed(1)}k
              </div>
              <div className="text-[11px] text-emerald-700">
                tonnes (of {(res.wasteTonnes / 1e3).toFixed(0)}k)
              </div>
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-medium text-slate-700">
              2025 Footprint: Before vs. After Improvements
            </div>
            <div className="h-52 min-w-0 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 6, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={CHART_THEME.grid}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="metric"
                    tick={{ fontSize: 12, fill: CHART_THEME.text }}
                    axisLine={{ stroke: CHART_THEME.axis }}
                    tickLine={false}
                  />
                  <YAxis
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
                  />
                  <Legend wrapperStyle={{ color: CHART_THEME.label, fontSize: '12px' }} />
                  <Bar
                    dataKey="Baseline"
                    name="2025 Baseline"
                    fill={CHART_THEME.baseline}
                    radius={[4, 4, 0, 0]}
                    barSize={42}
                  />
                  <Bar
                    dataKey="Scenario"
                    name="With Scenario Levers"
                    fill={CHART_THEME.status.improving}
                    radius={[4, 4, 0, 0]}
                    barSize={42}
                  >
                    {chartData.map((item) => (
                      <Cell
                        key={item.metric}
                        fill={getRelativePerformanceColor(
                          item.Scenario,
                          item.Baseline,
                          'lower',
                        )}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
