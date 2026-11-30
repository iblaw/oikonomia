import { useState } from 'react'
import { Globe2 } from 'lucide-react'
import { EnvironmentalPanel } from '@/components/overview/EnvironmentalPanel'
import { SupplyPanel } from '@/components/overview/SupplyPanel'
import { WastageProcurementPanel } from '@/components/overview/WastageProcurementPanel'
import { getCountries } from '@/services/healthcapApi'
import type { AnalysisScope, WhoRegion } from '@/types/healthcap'

interface DetailedAnalysisSectionProps {
  selectedRegion: WhoRegion | 'ALL'
}

interface CountrySelection {
  region: WhoRegion | 'ALL'
  countryId: number | 'ALL'
}

export function DetailedAnalysisSection({
  selectedRegion,
}: DetailedAnalysisSectionProps) {
  const countriesInRegion = getCountries(selectedRegion)
  const [countrySelection, setCountrySelection] = useState<CountrySelection>({
    region: selectedRegion,
    countryId: 'ALL',
  })
  const countryId =
    countrySelection.region === selectedRegion ? countrySelection.countryId : 'ALL'

  const selectedCountry =
    countryId === 'ALL'
      ? null
      : (countriesInRegion.find((c) => c.country_id === countryId) ?? null)

  const scope: AnalysisScope = selectedCountry
    ? { type: 'country', countryId: selectedCountry.country_id }
    : selectedRegion !== 'ALL'
      ? { type: 'region', region: selectedRegion }
      : { type: 'all' }

  const scopeLabel = selectedCountry
    ? `${selectedCountry.country_name} (${selectedCountry.iso3})`
    : selectedRegion !== 'ALL'
      ? `${selectedRegion} (${countriesInRegion.length} ${countriesInRegion.length === 1 ? 'country' : 'countries'})`
      : 'All 32 Countries (212 regions)'

  return (
    <section id="detailed-analysis" className="motion-reveal min-w-0 space-y-5">
      <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-0.5">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Detailed Analysis
          </h2>
          <p className="text-xs text-slate-600">
            Explore hospital capacity, supply needs, ordering waste, and environmental impact.
            Use the sticky region filter above, or drill down to a country here.
          </p>
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <label className="flex min-h-11 w-full min-w-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 sm:min-h-9 sm:w-auto">
            <Globe2 className="h-3.5 w-3.5 text-teal-700" />
            <span className="sr-only">Country filter</span>
            <select
              aria-label="Country scope"
              value={String(countryId)}
              onChange={(e) => {
                const v = e.target.value
                setCountrySelection({
                  region: selectedRegion,
                  countryId: v === 'ALL' ? 'ALL' : Number(v),
                })
              }}
              className="min-w-0 flex-1 bg-transparent text-xs font-medium text-slate-800 focus:outline-none sm:flex-none"
            >
              <option value="ALL">
                {selectedRegion === 'ALL'
                  ? 'All 32 Countries'
                  : `All in ${selectedRegion} (${countriesInRegion.length})`}
              </option>
              {countriesInRegion.map((c) => (
                <option key={c.country_id} value={c.country_id}>
                  {c.country_name} ({c.iso3})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">
        <SupplyPanel scope={scope} scopeLabel={scopeLabel} />
        <WastageProcurementPanel scope={scope} scopeLabel={scopeLabel} />
      </div>

      <EnvironmentalPanel scope={scope} scopeLabel={scopeLabel} />
    </section>
  )
}
