import { CheckCircle2, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { getCaveatsV3, getRegionalActions } from '@/services/healthcapApi'
import type { WhoRegion } from '@/types/healthcap'

interface ActionableInsightsSectionProps {
  selectedRegion: WhoRegion | 'ALL'
  onSelectRegion: (region: WhoRegion | 'ALL') => void
}

export function ActionableInsightsSection({
  selectedRegion,
  onSelectRegion,
}: ActionableInsightsSectionProps) {
  const regionalActions = getRegionalActions(selectedRegion)
  const caveats = getCaveatsV3()

  return (
    <section id="actionable-insights" className="motion-reveal min-w-0 space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Priority Action Plan
        </h2>
        <p className="text-sm text-slate-600">
          {selectedRegion === 'ALL'
            ? 'Select a WHO region to review its planning priorities, supporting evidence, and data limitations.'
            : `Review the evidence and planning priorities for ${selectedRegion}. These are options to assess locally, not automatic resource decisions.`}
        </p>
      </div>

      {/* Regional Priority Section */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3
            aria-live="polite"
            className="flex min-w-0 items-center gap-2 text-base font-semibold text-slate-900"
          >
            <MapPin className="h-4 w-4 text-teal-700" />
            {selectedRegion === 'ALL'
              ? 'Priority Action Plan by WHO Region'
              : `Priority Action Plan: ${selectedRegion}`}
          </h3>
          {selectedRegion !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSelectRegion('ALL')}
              className="min-h-11 shrink-0 rounded-md border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:min-h-9"
            >
              Show all 6 regions
            </button>
          )}
        </div>

        <div
          className={cn(
            'grid grid-cols-1 gap-4',
            selectedRegion === 'ALL' && 'md:grid-cols-2 xl:grid-cols-3',
          )}
        >
          {regionalActions.map((reg) => (
            <Card
              key={reg.region}
              className={cn(
                'flex min-w-0 flex-col justify-between transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2',
                selectedRegion === 'ALL'
                  ? 'cursor-pointer hover:border-teal-300 hover:shadow-sm'
                  : 'border-l-4 border-l-teal-700',
              )}
              role={selectedRegion === 'ALL' ? 'button' : undefined}
              tabIndex={selectedRegion === 'ALL' ? 0 : undefined}
              aria-pressed={selectedRegion === 'ALL' ? false : undefined}
              aria-label={
                selectedRegion === 'ALL'
                  ? `View the ${reg.region} priority action plan`
                  : undefined
              }
              onClick={
                selectedRegion === 'ALL' ? () => onSelectRegion(reg.region) : undefined
              }
              onKeyDown={
                selectedRegion === 'ALL'
                  ? (event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        onSelectRegion(reg.region)
                      }
                    }
                  : undefined
              }
            >
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base text-slate-900">{reg.region}</CardTitle>
                  <Badge variant="neutral">
                    {reg.countries} {reg.countries === 1 ? 'country' : 'countries'} ·{' '}
                    {reg.health_regions} regions
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
                  <div className="rounded-md bg-slate-50 px-2.5 py-1.5">
                    <div className="text-[10px] font-medium text-slate-500">Under strain</div>
                    <div className="text-sm font-bold text-slate-900 tabular-nums">
                      {reg.share_under_strain_pct.toFixed(0)}%
                    </div>
                  </div>
                  <div className="rounded-md bg-slate-50 px-2.5 py-1.5">
                    <div className="text-[10px] font-medium text-slate-500">Wait reversed</div>
                    <div className="text-sm font-bold text-slate-900 tabular-nums">
                      {reg.backlog_reversed_pct.toFixed(0)}%
                    </div>
                  </div>
                  <div className="rounded-md bg-slate-50 px-2.5 py-1.5">
                    <div className="text-[10px] font-medium text-slate-500">Over-ordering</div>
                    <div className="text-sm font-bold text-teal-800 tabular-nums">
                      {reg.over_order_forecast_pct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-md bg-slate-50 px-2.5 py-1.5">
                    <div className="text-[10px] font-medium text-slate-500">Beds freed</div>
                    <div className="text-sm font-bold text-teal-800 tabular-nums">
                      {reg.beds_freed.toLocaleString()}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <ol className="space-y-1.5 text-xs leading-relaxed text-slate-700">
                  {reg.actions.map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="rounded-md border border-amber-200/70 bg-amber-50/50 px-2.5 py-1.5 text-[11px] text-amber-900">
                  <strong>Note:</strong> {reg.caveat}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* What the data cannot show */}
      <Card className="border-slate-200 bg-slate-50/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-slate-900">
            What the Data Cannot Show
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600">
            {caveats.map((c, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </section>
  )
}
