import { AlertTriangle, Calculator, Database, FlaskConical, Layers, ShieldAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const HEADLINE_MEASURES = [
  {
    measure: 'Intensive-care occupancy change',
    formula: 'Average ICU occupancy during the acute pandemic phase minus the pre-pandemic average.',
  },
  {
    measure: 'Backlog rise',
    formula: 'Average elective wait in 2021 minus the average in 2019.',
  },
  {
    measure: 'Countries with a similar rise',
    formula: 'Countries whose wait-time increase was within 3 weeks of the middle country’s increase.',
  },
  {
    measure: 'Share of backlog recovered',
    formula: 'The share of the increase from 2019 to the 2020–24 peak that had fallen by 2024.',
  },
  {
    measure: 'Emergency-care access low point',
    formula: 'The quarter with the lowest average share of emergency patients seen within 4 hours.',
  },
  {
    measure: 'Respiratory return',
    formula: 'The first quarter from 2021 Q4 onward when the measure returned to its pre-pandemic average or lower.',
  },
  {
    measure: 'Vacancy vs. burnout',
    formula: 'How strongly vacancies and burnout moved together across 1,484 region-survey records. This does not show that one caused the other.',
  },
  {
    measure: 'Burnout change after 2022',
    formula: 'The 2024 burnout score minus the 2022 score; a negative result means the score fell.',
  },
]

const FACTORS = [
  { assumption: 'General bed occupancy', value: '85%', source: 'Operational assumption' },
  { assumption: 'Average length-of-stay reduction', value: '0.5 days', source: 'Scenario starting value' },
  { assumption: 'Readmission target within 30 days', value: '12.5%', source: 'Scenario starting value' },
  { assumption: 'Share of beds used for intensive care', value: '4%', source: 'Illustrative hospital share' },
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
    assumption: 'Single-use consumables per occupied bed-day',
    value: '20 units / bed-day',
    source: 'Illustrative single-use basket',
  },
]

export function MethodPage() {
  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <div className="motion-reveal space-y-2">
        <Badge variant="default">How the prototype works</Badge>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          How to read the data, estimates, and scenarios
        </h1>
        <p className="max-w-3xl text-sm text-slate-600">
          This page explains where the figures come from, how the prototype estimates future
          pressure and resource use, and what those estimates can and cannot tell you.
        </p>
        <p className="max-w-3xl rounded-lg bg-slate-100 p-3 text-xs leading-relaxed text-slate-700">
          The figures are simulated, not real health-system results. Historical examples run from
          2018 Q1 through 2024 Q4. Forecast examples stop at 2025 Q4, so they are not current
          forecasts. Scenario results are estimates based on the assumptions listed below, not
          promises of savings or improved care.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-teal-700" />
            <CardTitle>1. What data is included</CardTitle>
          </div>
          <CardDescription>
            The bundled dataset covers 212 fictional health-system regions in 32 countries from
            2018 Q1 to 2024 Q4. It has no missing values in the included tables. ICU means
            intensive care unit; ED means emergency department.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">How regional figures are combined</div>
            <p className="mt-1">
              A country figure combines its regions, giving more weight to regions with larger
              populations. The overall figure then averages the country figures, so each of the 32
              countries counts equally.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">Time periods and country groups</div>
            <p className="mt-1">
              Comparisons use four periods: before the pandemic (2018 Q1–2020 Q1), acute pandemic
              (2020 Q2–2021 Q3), recovery (2021 Q4–2022 Q4), and after the pandemic (2023 Q1–2024
              Q4). The EU comparison includes 10 EU member countries; the UK is shown separately.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-teal-700" />
            <CardTitle>2. How to read the headline measures</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto" role="region" aria-label="Headline measures table" tabIndex={0}>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Measure</th>
                  <th className="py-2 font-semibold">How it is calculated</th>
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

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-teal-700" />
            <CardTitle>3. How pressure and forecasts are estimated</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200/80 p-4 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">Regional pressure groups</div>
            <p className="mt-1.5">
              Each region is compared using five signals from 2024: ICU occupancy, emergency
              patients seen within 4 hours, elective waits, staff vacancies, and burnout. The signals
              are combined into a 0–100 pressure score, then regions with similar scores are grouped
              as <strong>Resilient</strong>, <strong>Stretched</strong>, or{' '}
              <strong>Under strain</strong>. These are broad comparison groups, not a clinical
              safety rating. The “main pressure” label identifies the signal furthest in the
              unfavourable direction.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 p-4 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">Quarterly hospital outlook</div>
            <p className="mt-1.5">
              The outlook estimates elective waiting time, emergency access, and ICU occupancy for
              each of the next four quarters. It uses recent levels and changes in these measures,
              together with historical and regional context. Models trained on data through 2023 Q4
              were checked against 2024 results and compared with a simple “no change” estimate.
              The shaded 80% range is based on the size of earlier forecast errors; it shows
              uncertainty, not a guarantee. This check uses simulated data and does not show that
              acting on a forecast improves real-world care. The available forecast ends in 2025 Q4
              and is not a forecast for today.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 p-4 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">Comparing resources and access</div>
            <p className="mt-1.5">
              A separate comparison looks at country averages for 2023–24. It considers resources
              (health spending per person, doctors, nurses, and beds per 1,000 people) alongside
              access measures (emergency care within 4 hours, elective waiting times, and
              readmissions). This is a relative comparison of the selected measures, not a ranking
              of overall health-system quality or proof that spending caused an outcome.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200/80 p-4 text-xs leading-relaxed text-slate-700">
            <div className="font-semibold text-slate-900">What the data could not explain</div>
            <p className="mt-1.5">
              We tested whether spending, beds, length of stay, and workforce could explain
              differences in elective waiting times from 2022–24. When whole countries were left out
              of the test, the model did not predict well. The available data therefore cannot tell
              us which of these factors drove recovery, and we do not make cause-and-effect claims.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-teal-700" />
            <CardTitle>4. How supplies, capacity, waste, and carbon are estimated</CardTitle>
          </div>
          <CardDescription>
            The dataset does not contain actual supply orders, inventory, or waste records. These
            figures are estimates built from hospital bed use and the assumptions below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-700 space-y-1">
            <div>
              <strong>Starting point:</strong> we estimate the number of beds from beds per 1,000
              people and population. We then estimate how many days general and intensive-care beds
              are occupied. For the annual footprint, this uses 365 days; the quarterly outlook uses
              91.25 days per quarter.
            </div>
            <div>
              <strong>Scenario controls:</strong> you can change general-bed occupancy, the assumed
              reduction in average length of stay, and the readmission target. The estimate adds
              bed-days from shorter stays to bed-days from reducing readmissions that are above the
              target. It keeps the number of first admissions the same and converts freed bed-days
              into the equivalent number of beds available over a year.
            </div>
            <div>
              <strong>When savings are shown:</strong> estimated carbon and waste reductions assume
              that freed beds are not filled with other patients. If the beds are reused, the
              benefit is capacity to treat more people without building more beds, not a reduction
              in emissions or waste.
            </div>
            <div>
              <strong>Quarterly supply outlook:</strong> estimated use assumes 20 consumable units
              per bed-day and 85% occupancy for general beds. The ICU estimate uses the existing
              2025 ICU forecast. Its range reflects uncertainty in that ICU forecast only; it does
              not account for changes in consumption, purchasing, or available stock.
            </div>
            <div>
              <strong>Supply ordering comparison:</strong> a 2024 modelled backtest on the synthetic
              data compares ordering 10% above the previous year’s simulated use with ordering from
              estimated 2024 use plus an extra buffer intended to cover roughly 95% of the modelled
              forecast error. Stock left over beyond a four-quarter shelf life is counted as waste
              in this model. These are not observed orders, stock levels, expiry, or stockouts.
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-700">
            Carbon is reported as carbon dioxide equivalent (CO₂e), a common unit for comparing
            greenhouse gases. The table shows the per-bed-day values and other defaults used in the
            estimates. Where a published source is listed, the value is used as a planning
            assumption, not as a measurement from these fictional regions.
          </p>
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
            <CardTitle>5. What each resource area can tell you</CardTitle>
          </div>
          <CardDescription>
            The Overview brings the available measures together, while distinguishing simulated
            figures, model estimates, and information the dataset does not contain.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-xs leading-relaxed text-slate-700 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
            <strong className="text-slate-900">Manpower</strong>
            <p className="mt-1">
              Doctor and nurse numbers, vacancies, burnout, and international recruitment are
              simulated annual measures. They do not show staff rosters, shift cover, specialties,
              or how many people are available to work.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
            <strong className="text-slate-900">Materials</strong>
            <p className="mt-1">
              Demand and procurement figures are modelled from bed use and assumed consumption.
              There are no item-level stock counts, purchase records, expiry records, or confirmed
              stockout events.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
            <strong className="text-slate-900">Money</strong>
            <p className="mt-1">
              Simulated annual health spending per person and country income and health-system
              categories provide background only. Facility budgets, insurance cover, and patient
              costs are not included.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
            <strong className="text-slate-900">Demand and health need</strong>
            <p className="mt-1">
              Disease measures are simulated and do not all use the same definition. Recorded rates
              also depend on testing and reporting. Cardiovascular and cancer rates are not adjusted
              to account for differences in age; the diabetes rate is adjusted for age.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 md:col-span-2">
            <strong className="text-slate-900">Impact and recovery</strong>
            <p className="mt-1">
              Emergency access, waiting times, readmissions, and mortality are simulated measures.
              Changes in available capacity, carbon, and waste are scenario estimates. The dataset
              does not measure patient volumes treated, actual waste, or real supply availability,
              so the prototype cannot confirm that more patients were served or waste was reduced.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-700" />
            <CardTitle>Materials request and surplus board</CardTitle>
          </div>
          <CardDescription>
            The buttons in the Materials portfolio open forms to record a supply need or surplus.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-xs leading-relaxed text-slate-700">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Entries are saved in this browser only. They are not sent to a server or shared with other users or facilities.</li>
            <li>The board does not check stock, assess whether a supply is suitable, connect a request to an offer, or arrange a transfer.</li>
            <li>No supplies are reserved or moved. Do not enter information that could identify a patient.</li>
          </ul>
        </CardContent>
      </Card>

      <Card className="border-amber-200 bg-amber-50/40">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            <CardTitle className="text-base text-amber-950">6. Important limitations</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-amber-950/90">
            <li>
              <strong>Simulated information:</strong> performance, workforce, spending, and regional
              records are created for the 10Alytics 2026 hackathon; they do not describe real
              countries or hospitals.
            </li>
            <li>
              <strong>Not proof of cause:</strong> two measures moving together does not prove that
              one caused the other. The prototype cannot show that a planning choice will improve
              care.
            </li>
            <li>
              <strong>Disease reporting:</strong> recorded rates depend on access to diagnosis and
              reporting, as well as underlying health needs. Cardiovascular and cancer rates are not
              age-adjusted; diabetes prevalence is.
            </li>
            <li>
              <strong>Estimates are not observations:</strong> supply use, capacity, waste, and
              carbon results depend on the assumptions shown here. They are not measured stock,
              savings, or environmental outcomes.
            </li>
            <li>
              <strong>Use local review:</strong> check data quality, safety, fairness, and local
              conditions with the people responsible before using any estimate in a real decision.
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
