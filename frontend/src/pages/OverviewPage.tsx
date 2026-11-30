import { useState } from 'react'
import { Globe2, ShieldCheck } from 'lucide-react'
import { ActionableInsightsSection } from '@/components/overview/ActionableInsightsSection'
import { CapacityPanel } from '@/components/overview/CapacityPanel'
import { DetailedAnalysisSection } from '@/components/overview/DetailedAnalysisSection'
import { ExecutiveSection } from '@/components/overview/ExecutiveSection'
import { ResourcePortfolioSection } from '@/components/overview/ResourcePortfolioSection'
import { cn } from '@/lib/utils'
import { SUPPLY_CONFIG, WHO_REGIONS } from '@/services/healthcapApi'
import type { WhoRegion } from '@/types/healthcap'

export function OverviewPage() {
  const [selectedRegion, setSelectedRegion] = useState<WhoRegion | 'ALL'>('ALL')

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      {/* Global WHO Region Filter Bar */}
      <div className="motion-reveal sticky top-16 z-20 min-w-0 rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-xs backdrop-blur-sm sm:p-4">
        <div className="flex min-w-0 flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-2 text-xs text-slate-600">
            <Globe2 className="h-4 w-4 shrink-0 text-teal-700" />
            <span className="min-w-0">
              <strong className="font-semibold text-slate-900">View by WHO Region:</strong>{' '}
              Select a region to update the resource portfolio, findings, detailed charts, and action priorities.
            </span>
          </div>
          <div className="min-w-0 lg:hidden">
            <label htmlFor="mobile-region-filter" className="sr-only">
              Filter by WHO region
            </label>
            <select
              id="mobile-region-filter"
              value={selectedRegion}
              onChange={(event) => {
                const value = event.target.value
                if (value === 'ALL') {
                  setSelectedRegion('ALL')
                  return
                }

                const region = WHO_REGIONS.find((item) => item === value)
                if (region) setSelectedRegion(region)
              }}
              className="min-h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
            >
              <option value="ALL">Global</option>
              {WHO_REGIONS.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </div>
          <div
            role="group"
            aria-label="Filter by WHO region"
            className="hidden min-w-0 flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 lg:flex lg:max-w-[58%]"
          >
            <button
              type="button"
              aria-pressed={selectedRegion === 'ALL'}
              onClick={() => setSelectedRegion('ALL')}
              className={cn(
                'min-h-9 shrink-0 rounded-md px-3 py-1 text-xs font-medium transition-colors',
                selectedRegion === 'ALL'
                  ? 'mono-active bg-white text-teal-800 shadow-xs ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              Global
            </button>
            {WHO_REGIONS.map((region) => (
              <button
                key={region}
                type="button"
                aria-pressed={selectedRegion === region}
                onClick={() => setSelectedRegion(region)}
                className={cn(
                  'min-h-9 shrink-0 rounded-md px-3 py-1 text-xs font-medium transition-colors',
                  selectedRegion === region
                    ? 'mono-active bg-white text-teal-800 shadow-xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {region}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ResourcePortfolioSection selectedRegion={selectedRegion} />

      <section className="motion-reveal min-w-0 rounded-xl bg-white p-4 text-slate-900 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <p className="text-sm font-semibold">Recovery planning brief</p>
            <h2 className="max-w-3xl text-2xl font-semibold tracking-tight sm:text-3xl">
              Plan capacity around the care people need
            </h2>
            <p className="max-w-4xl text-sm leading-relaxed text-slate-700">
              This prototype reviews health-system data from 2018 Q1 to 2024 Q4 and illustrates
              forecasts through 2025 Q4. Use it to explore patient access, hospital capacity,
              workforce, and essential supplies, then validate options with local teams.
            </p>
            <p className="max-w-4xl text-xs leading-relaxed text-slate-600">
              {SUPPLY_CONFIG.SYNTHETIC_FOOTER} Forecasts and what-if scenarios support planning;
              they are not guaranteed outcomes or automatic allocation instructions.
            </p>
          </div>
        </div>
      </section>

      <CapacityPanel
        scope={
          selectedRegion === 'ALL'
            ? { type: 'all' }
            : { type: 'region', region: selectedRegion }
        }
        scopeLabel={selectedRegion === 'ALL' ? 'Global' : selectedRegion}
      />
      <ExecutiveSection selectedRegion={selectedRegion} />
      <hr className="border-slate-200/80" />
      <DetailedAnalysisSection selectedRegion={selectedRegion} />
      <hr className="border-slate-200/80" />
      <ActionableInsightsSection
        selectedRegion={selectedRegion}
        onSelectRegion={setSelectedRegion}
      />
    </div>
  )
}
