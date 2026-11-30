import { AlertTriangle, Calculator, Database, FlaskConical, Layers, ShieldAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const HEADLINE_MEASURES = [
  {
    measure: 'ICU shock',
    formula: 'mean ICU occupancy in the Acute phase − mean in the Pre-Pandemic phase',
  },
  {
    measure: 'Backlog rise',
    formula: 'mean elective wait 2021 − mean 2019 (calendar years)',
  },
  {
    measure: '"Similar rise"',
    formula: 'country rise within ±3 weeks of the median rise',
  },
  {
    measure: 'Share of backlog reversed',
    formula: '(peak annual wait 2020–24 − 2024 wait) / (peak − 2019 wait)',
  },
  {
    measure: 'ED low point',
    formula: 'quarter with the lowest all-country mean of ed_4hr_pct',
  },
  {
    measure: 'Respiratory return',
    formula: 'first quarter from 2021 Q4 at or below the Pre-Pandemic mean',
  },
  {
    measure: 'Vacancy vs. burnout',
    formula: 'Pearson r across all 1,484 region-survey years',
  },
  {
    measure: 'Burnout change after 2022',
    formula: 'burnout 2024 − burnout 2022',
  },
]

const FACTORS = [
  { assumption: 'General bed occupancy', value: '85%', source: 'Operational assumption' },
  { assumption: 'ICU share of hospital beds', value: '4%', source: 'Illustrative hospital share' },
  {
    assumption: 'CO₂e per inpatient bed-day',
    value: '37.9 kg',
    source: 'UK acute trust, BMJ Innovations (2025)',
  },
  {
    assumption: 'CO₂e per ICU bed-day',
    value: '138.0 kg',
    source: 'Prasad et al., Int J Life Cycle Assess (2021)',
  },
  {
    assumption: 'Waste per bed-day',
    value: '5.5 kg',
    source: 'Prasad et al. (2021)',
  },
  {
    assumption: 'Consumables basket',
    value: '20 units / bed-day',
    source: 'Illustrative single-use basket',
  },
]

export function MethodPage() {
  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <div className="motion-reveal space-y-2">
        <Badge variant="default">Methodology &amp; Assumptions</Badge>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Method Notes, Formulas &amp; Caveats
        </h1>
        <p className="max-w-3xl text-sm text-slate-600">
          Transparent documentation of how Oikonomia aggregates regional records, scores capacity
          strain, generates 4-quarter forecasts, and models supply wastage and environmental impact.
        </p>
        <p className="max-w-3xl rounded-lg bg-slate-100 p-3 text-xs leading-relaxed text-slate-700">
          This prototype uses simulated data from 2018 Q1 to 2024 Q4. Its forecast examples cover
          2025 Q1 to 2025 Q4, so they demonstrate the approach rather than current 2026 conditions.
          Scenario results are estimates based on the assumptions shown below.
        </p>
      </div>

      {/* Data & Aggregation */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-teal-700" />
            <CardTitle>1. Data Scope &amp; Aggregation</CardTitle>
          </div>
          <CardDescription>
            Five-table star schema (country, date, health_system, health_performance, workforce)
            covering 212 fictional regions across 32 countries from 2018 Q1 to 2024 Q4 with zero
            missing values.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">Country &amp; Overall Weighting</div>
            <p className="mt-1">
              <strong>Country value</strong> = population-weighted mean of its regions (weight:{' '}
              <code className="rounded bg-slate-200/70 px-1 py-0.5 text-[11px]">
                population_thousands
              </code>
              ). <strong>Overall value</strong> = simple mean across the 32 countries so each
              country counts once.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">Pandemic Phases &amp; Groups</div>
            <p className="mt-1">
              <strong>Pre-Pandemic:</strong> 2018 Q1–2020 Q1 · <strong>Acute:</strong> 2020
              Q2–2021 Q3 · <strong>Recovery:</strong> 2021 Q4–2022 Q4 ·{' '}
              <strong>Post-Pandemic:</strong> 2023 Q1–2024 Q4. EU comparison covers the 10 EU
              member countries (the UK is compared separately).
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Headline Measures */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-teal-700" />
            <CardTitle>2. Headline Measures</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto" role="region" aria-label="Headline measures table" tabIndex={0}>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Measure</th>
                  <th className="py-2 font-semibold">Formula</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {HEADLINE_MEASURES.map((row) => (
                  <tr key={row.measure}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      {row.measure}
                    </td>
                    <td className="py-2.5">{row.formula}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Analytical Models */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-teal-700" />
            <CardTitle>3. Models &amp; Evaluation</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200/80 p-4 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">Strain Score (Early Warning)</div>
            <p className="mt-1.5">
              For 2024, each region gets a z-score across ICU occupancy, ED 4-hour % (reversed),
              elective wait, vacancy rate, and burnout. The mean z-score is rescaled 0–100, and
              K-means (k = 3) assigns regions into <strong>Resilient</strong>,{' '}
              <strong>Stretched</strong>, and <strong>Under strain</strong>. The main driver is the
              indicator with the largest z-score.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 p-4 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">Direct Multi-Horizon Forecasts</div>
            <p className="mt-1.5">
              One global <code className="rounded bg-slate-100 px-1">HistGradientBoostingRegressor</code>{' '}
              per target (elective wait, ED 4-hr %, ICU occupancy) and horizon (1–4 quarters)
              predicts change from quarter <em>t</em>. Backtested on 2024 Q1–Q4 (trained to 2023 Q4)
              against naive persistence; 80% intervals equal forecast ± 1.2816 × backtest residual
              SD.
            </p>
            <p className="mt-2 text-slate-600">
              In plain language: the chart estimates each measure for up to four quarters ahead.
              The shaded interval shows a range based on past errors, not a guarantee that the
              result will fall inside it.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 p-4 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">Resource Efficiency (DEA)</div>
            <p className="mt-1.5">
              Input-oriented Data Envelopment Analysis with variable returns to scale (BCC) on
              2023–24 country means. Inputs: spend per person, doctors, nurses, and beds per 1,000.
              Outputs: ED 4-hour %, 100 / elective wait, and 100 − readmission %.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 p-4 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">Drivers Test (Null Result)</div>
            <p className="mt-1.5">
              Gradient-boosting models predicting 2022–24 elective waits from spend, beds, length of
              stay, and workforce under country-held-out GroupKFold validation yielded mean R² &lt;
              0. Because structural resourcing does not predict country recovery here, no causal
              driver claims are made.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Supplies, Waste & Carbon */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-teal-700" />
            <CardTitle>4. Supplies, Waste &amp; Carbon Modeling</CardTitle>
          </div>
          <CardDescription>
            Because the dataset contains no direct supply or procurement records, consumables,
            clinical waste, and carbon footprint are modeled from projected inpatient and ICU
            bed-days.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-700 space-y-1">
            <div>
              <strong>Activity equations:</strong> beds = beds_per_1000 × population (thousands) ·
              general bed-days = beds × (1 − ICU share) × 91.25 × general occupancy · ICU bed-days =
              beds × ICU share × 91.25 × ICU occupancy.
            </div>
            <div>
              <strong>Capacity scenario:</strong> freed bed-days = bed-days × (LOS cut / current LOS
              + max(readmission − target, 0) / 100), holding first admissions fixed; equivalent beds
              = freed bed-days / (365 × occupancy).
            </div>
            <div>
              <strong>Procurement backtest (2024):</strong> Rule of thumb orders 2023 use + 10%;
              Forecast-led orders forecast 2024 use + z(95%) × forecast error SD. Stock exceeding
              4-quarter shelf life is treated as expired waste.
            </div>
          </div>

          <div className="overflow-x-auto" role="region" aria-label="Model assumptions table" tabIndex={0}>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Factor / Assumption</th>
                  <th className="py-2 pr-4 font-semibold">Default</th>
                  <th className="py-2 font-semibold">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {FACTORS.map((f) => (
                  <tr key={f.assumption}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{f.assumption}</td>
                    <td className="py-2.5 pr-4 font-semibold text-teal-800 tabular-nums">
                      {f.value}
                    </td>
                    <td className="py-2.5">{f.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-teal-700" />
            <CardTitle>Resource portfolio data status</CardTitle>
          </div>
          <CardDescription>
            The Overview groups available indicators by portfolio while keeping
            synthetic observations separate from modeled estimates and missing operational data.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-xs leading-relaxed text-slate-700 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
            <strong className="text-slate-900">Manpower</strong>
            <p className="mt-1">
              Doctors, nurses, vacancies, burnout, and international recruitment are synthetic
              annual region-survey measures. They do not provide role rosters, shifts, or staffed
              capacity.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
            <strong className="text-slate-900">Materials</strong>
            <p className="mt-1">
              Procurement estimates are modeled from bed-days and assumed use. The dataset has no
              item-level stock, purchasing, expiry, or observed stockout records.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
            <strong className="text-slate-900">Money</strong>
            <p className="mt-1">
              Synthetic annualised health spending per person and reference income/healthcare-model
              classifications are context only. Budgets, insurance, and patient financial records
              are not included.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
            <strong className="text-slate-900">Demand and health need</strong>
            <p className="mt-1">
              Disease indicators are synthetic and use different definitions. Recorded rates
              reflect diagnostic access and reporting; cardiovascular and cancer rates are crude,
              while diabetes is age-adjusted.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 md:col-span-2">
            <strong className="text-slate-900">Impact and recovery</strong>
            <p className="mt-1">
              Emergency access, waits, readmissions, and mortality are synthetic measures.
              Capacity, carbon, and waste reductions are scenario estimates. Patient volumes,
              observed waste, and actual supply availability are not measured, so this prototype
              cannot yet verify that more patients were served or waste was reduced.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-700" />
            <CardTitle>Planning and transfer workflow boundary</CardTitle>
          </div>
          <CardDescription>
            The Planning page is a browser-local process demonstration, not an operational inventory system.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-xs leading-relaxed text-slate-700">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Decision records, approvals, and review outcomes are fictional and stored in the current browser only.</li>
            <li>Approver labels simulate roles; there is no user identity, authorization, or server-side audit log.</li>
            <li>Transfer matching checks the demo item code and unit plus listed quantity, lot, expiry, storage, sealed packaging, and a demo eligibility flag. It does not make a clinical or regulatory eligibility decision.</li>
            <li>Dispatch, receipt, and ledger changes affect only fictional local records. No stock is reserved or moved in a real facility.</li>
            <li>Patient-to-patient donation or resale is not supported.</li>
          </ul>
        </CardContent>
      </Card>

      {/* Caveats */}
      <Card className="border-amber-200 bg-amber-50/40">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            <CardTitle className="text-base text-amber-950">5. Limitations &amp; Caveats</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-amber-950/90">
            <li>
              <strong>Synthetic data:</strong> all patterns reflect the hackathon simulation, not
              real-world country or hospital performance.
            </li>
            <li>
              <strong>Association vs. causation:</strong> observed correlations (such as vacancy vs.
              burnout r = 0.58) do not establish causal mechanisms.
            </li>
            <li>
              <strong>Crude disease rates:</strong> cardiovascular and cancer rates are not
              age-standardised (diabetes prevalence is the exception), and recorded incidence depends
              on diagnostic and registry capacity.
            </li>
            <li>
              <strong>Modeled supply &amp; carbon estimates:</strong> consumable volumes, waste, and
              CO₂e totals depend directly on the stated per-bed-day assumptions.
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
