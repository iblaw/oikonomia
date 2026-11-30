import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CHART_THEME } from '@/lib/chartTheme'
import { getProcurementAnalysis } from '@/services/healthcapApi'

import type { AnalysisScope } from '@/types/healthcap'

interface WastageProcurementPanelProps {
  scope: AnalysisScope
  scopeLabel: string
}

export function WastageProcurementPanel({
  scope,
  scopeLabel,
}: WastageProcurementPanelProps) {
  const proc = getProcurementAnalysis(scope)

  return (
    <Card className="flex flex-col justify-between overflow-hidden">
      <CardHeader className="border-b border-slate-100 bg-slate-50/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="default">3. Wastage &amp; Procurement</Badge>
          <span className="text-xs text-slate-500">{scopeLabel}</span>
        </div>
        <CardTitle className="pt-1 text-lg">
          Old Way vs. Smart Way of Ordering Supplies (2024 Test)
        </CardTitle>
        <CardDescription>
          We compared two ordering approaches against what hospitals actually used in 2024: the old
          way (&quot;order 10% more than last year&quot;) vs. a smarter forecast-based method.{' '}
          {scope.type === 'country'
            ? 'Regional breakdown.'
            : 'Showing countries in scope with the most excess.'}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        <div className="grid grid-cols-1 gap-3 min-[440px]:grid-cols-3">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="text-xs text-slate-500">Old method (order +10%)</div>
            <div className="mt-0.5 text-xl font-bold text-slate-800 tabular-nums">
              {proc.naiveExcessPct}%
            </div>
            <div className="text-[11px] text-slate-500">more than actually needed</div>
          </div>

          <div className="rounded-lg border border-teal-200 bg-teal-50/60 p-3">
            <div className="text-xs text-teal-800">Smart ordering</div>
            <div className="mt-0.5 text-xl font-bold text-teal-950 tabular-nums">
              {proc.forecastExcessPct}%
            </div>
            <div className="text-[11px] text-teal-700">more than actually needed</div>
          </div>

          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
            <div className="text-xs text-emerald-800">Waste reduction</div>
            <div className="mt-0.5 text-xl font-bold text-emerald-950 tabular-nums">
              −{proc.excessCutPct}%
            </div>
            <div className="text-[11px] text-emerald-700">less unnecessary ordering</div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-2 text-xs font-medium text-slate-700">
            How Much Extra Was Ordered (Millions of Supply Units)
          </div>
          <div className="h-52 min-w-0 w-full sm:h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={proc.chartRows}
                margin={{ top: 6, right: 10, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={CHART_THEME.grid}
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: CHART_THEME.label }}
                  axisLine={{ stroke: CHART_THEME.axis }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: CHART_THEME.label }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  formatter={(v, name) => [`${v}M units`, String(name)]}
                  contentStyle={{
                    borderRadius: '0.5rem',
                    borderColor: CHART_THEME.tooltipBorder,
                    backgroundColor: CHART_THEME.tooltipBackground,
                    color: '#f1f5f2',
                    fontSize: '12px',
                  }}
                />
                <Legend                 wrapperStyle={{ color: CHART_THEME.label, fontSize: '12px' }} />
                <Bar
                  dataKey="naiveExcessM"
                  name="Last year + 10%"
                  fill={CHART_THEME.baseline}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="forecastExcessM"
                  name="Forecast-led"
                  fill={CHART_THEME.forecast}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
