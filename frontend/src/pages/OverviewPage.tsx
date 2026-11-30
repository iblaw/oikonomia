import { useState } from 'react'
import { Globe2, ShieldCheck } from 'lucide-react'
import { ActionableInsightsSection } from '@/components/overview/ActionableInsightsSection'
import { CapacityPanel } from '@/components/overview/CapacityPanel'
import { DetailedAnalysisSection } from '@/components/overview/DetailedAnalysisSection'
import { ExecutiveSection } from '@/components/overview/ExecutiveSection'
import { cn } from '@/lib/utils'
import { SUPPLY_CONFIG, WHO_REGIONS } from '@/services/healthcapApi'
import type { WhoRegion } from '@/types/healthcap'

export function OverviewPage() {
  const [selectedRegion, setSelectedRegion] = useState<WhoRegion | 'ALL'>('ALL')

  return (
    <div className="space-y-8">
      {/* Global WHO Region Filter Bar */}
      <div className="motion-reveal sticky top-[61px] z-20 rounded-xl border border-slate-200/90 bg-white/95 px-4 py-3 shadow-xs backdrop-blur-sm">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Globe2 className="h-4 w-4 shrink-0 text-teal-700" />
            <span>
              <strong className="font-semibold text-slate-900">View by WHO Region:</strong>{' '}
              Select a region to update the findings, detailed charts, and action priorities below.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setSelectedRegion('ALL')}
              className={cn(
                'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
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
                onClick={() => setSelectedRegion(region)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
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

      <section className="motion-reveal rounded-xl bg-white p-5 text-slate-900 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <p className="text-sm font-semibold">Recovery planning brief</p>
            <h1 className="max-w-3xl text-2xl font-semibold tracking-tight sm:text-3xl">
              Plan capacity around the care people need
            </h1>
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
