# Oikonomia: Resource Data Integration Plan

## Purpose

This plan describes how to incorporate the current dataset fields into Oikonomia as a WHO health-authority resource-planning prototype. It is a planning document, not approval to make every listed field a forecast or to use the prototype for live allocation.

The prototype's relevance test is whether its information helps authorities:

1. Serve more patients safely and equitably.
2. Keep essential supplies available.
3. Reduce avoidable waste without compromising care.

Each measure should help a user understand progress toward one or more of these outcomes, identify where results are changing, and consider a next step supported by evidence. Avoid treating any single indicator as an allocation rule.

## Product direction

Oikonomia should evolve from a report of indicators into a **resource-planning and review workflow**:

1. Agree on the health outcome and planning question.
2. Review the current state and forecast, with uncertainty.
3. Identify the geographies, populations, and services that may need attention.
4. Compare available resources and constraints in context.
5. Review transparent options or scenarios.
6. Record a locally approved decision and the assumptions behind it.
7. Track whether the expected outcome is moving in the desired direction.
8. Reassess, adapt, or reallocate resources as evidence changes.

For the current hackathon use case, the planning question is post-pandemic recovery. The data and measure design should remain adaptable to other outcomes, such as HIV service access or outbreak response, but those use cases need their own validated measures and data. A configurable platform is a later product phase, not something implied by changing labels in the current dashboard.

## Principles for integrating fields

- **Assign each field a role.** Separate outcomes, access signals, resources, need/context, operational constraints, and safeguards.
- **Keep context out of the outcome score.** Income group and healthcare model can explain or stratify comparisons, but should not directly make a place appear more or less successful.
- **Make comparisons fair and explicit.** Show group size, period, geographic level, missingness, and aggregation method.
- **Protect against false precision.** The current country set is small and deliberately assembled. Some categories have one country, so group-level averages can be misleading.
- **Separate observation, forecast, scenario, and decision.** Identify each clearly in text and charts.
- **Use evidence-backed assumptions visibly.** The hackathon can demonstrate assumptions when they are grounded in data or cited sources, but should show their values, rationale, sensitivity, and limits.
- **Never optimize throughput at the expense of safety, quality, equity, or essential supply availability.**
- **Update Method alongside product logic.** Any new field mapping, formula, forecast, comparison, scenario, or assumption must be described in Method in both plain language and technical detail.
- **Respect the synthetic-data boundary.** Country reference classifications may come from public sources, but performance, spending, workforce, and fictional health-system region data are simulated. Do not present simulated results as real country performance.

## Field inventory and intended use

### A. Country reference and system context

| Field | Role | Appropriate use | Guardrail |
|---|---|---|---|
| `who_region` | Geographic grouping | Global view by WHO region; region drill-down | Clarify when a region has very few represented countries. Eastern Mediterranean and South-East Asia each have one country in this sample. |
| `income_group` | Economic context | Stratified comparison and model diagnostics | It is a country-level classification, not a local wealth measure or a funding formula. Record its classification year. |
| `healthcare_model` | Editorial system context | Country profile, optional comparison filter, forecast performance checks | Mixed-system simplification, not a verified causal category or policy prescription. Keep the label editable and caveated. |
| `is_eu_member`, `is_oecd_member` | Membership context | Specific comparison cohorts where relevant | State the as-of date and cohort definition. Do not conflate membership with quality or resources. |
| `population_millions` | Country population reference | Denominators, per-person measures, and context | Dataset notes identify the population year; avoid mixing population vintages without disclosure. |
| `iso3`, `country_name`, `country_id` | Identity and joins | Reliable integration and display labels | Use stable codes for joins; names are display-only and can change. |

#### Healthcare-model handling

The supplied classes are Beveridge, Bismarck, National Health Insurance, Private Insurance Led, and Out-of-Pocket Led. These are editorial labels of complex mixed systems.

Recommended implementation:

1. Display the label in country metadata and expose it as an optional filter, not a default ranking.
2. Show the number and names of countries in every selected comparison group.
3. Add a plain-language note that systems may combine models and that this classification is simplified.
4. Use it for descriptive context and to check whether forecast errors vary by group.
5. Do not claim that a model caused better performance or use it to prescribe an allocation strategy.
6. Keep the field's source, definition, and as-of date in Data & Integrations documentation.

The Private Insurance Led group contains only the United States in this dataset. It cannot support meaningful multi-country group inference; show it as one-country context or suppress group statistics with an explanation.

#### Income-group handling

The income groups contain 19 high-income, 5 upper-middle-income, 4 lower-middle-income, and 4 low-income countries. Comparisons should show these counts, account for the small groups, and be described as exploratory. Income group is not a substitute for facility funding, local deprivation, or purchasing power.

### B. Health-system footprint and geography

| Field | Role | Appropriate use | Guardrail |
|---|---|---|---|
| `system_id`, `system_code` | Stable system-region identity | Joins, API resource identifiers, filter state | Do not use display names as primary keys. |
| `system_name` | Human-readable label | Region selection and reports | These regions are fictional; visibly label them in the demo. |
| `country_id` | Geographic relationship | Region-to-country drill-down | Validate consistency with the country dimension. |
| `area_type` | Geography descriptor | Demonstration of geographic segmentation only | The data dictionary says area type creates no rural/urban gradient in rates, staffing, waits, or outcomes. Do not imply that it explains observed performance. |
| `population_thousands` | Fictional regional denominator | Region-level weighted aggregation in the prototype | It is a simulated split of real country populations, not observed regional population data. Do not present the geographic detail as operationally real. |
| `hospitals_count` | Simulated footprint | Demonstrate a facility-footprint view | Derived from population and beds per 1,000. It does not measure staffed beds, service lines, opening hours, or functioning capacity. |

### C. Quarterly health performance and access

| Field | Role | Potential decision use | Important qualification |
|---|---|---|---|
| `elective_wait_weeks` | Access outcome | Track planned-care access and recovery | Pair the summary wait with list size, waiting-time distribution, referrals, cancellations, and completed treatments. |
| `ed_4hr_pct` | Timeliness/access indicator | Identify emergency access pressure | It does not reveal arrivals, acuity, boarding, or patient outcomes. |
| `icu_occupancy_pct` | Critical-care pressure indicator | Plan ICU capacity review | Occupancy alone does not show staffed/open beds, acuity, surge capacity, or unmet demand. |
| `readmission_30d_pct` | Quality and flow safeguard | Track return demand; candidate forecast after further validation | Interpret with case mix, discharge destination, access to follow-up, and outcomes. Lower is not always better if measurement or admission practices differ. |
| `avg_length_of_stay_days` | Flow measure | Support bed-flow review and candidate forecast | A shorter stay is not inherently better; check readmissions, complications, mortality, patient experience, and case mix. |
| `beds_per_1000` | Structural supply measure | Describe broad bed supply | Not staffed beds, bed availability, or forecast bed demand. |
| `respiratory_illness_pct` | Recorded health-need signal | Potential short-horizon seasonal or outbreak planning | Current simulated series has no designed winter seasonality. Do not claim seasonal skill without real surveillance and baseline tests. |
| `health_spend_per_capita_usd` | Resource context | Compare broad resource input with access and outputs | Annualised USD does not by itself account for purchasing power, inflation, benefit coverage, or allocation. |
| `cardiovascular_prevalence_pct` | Recorded health need | Longer-range planning research | Crude all-age recorded prevalence; affected by age and diagnostic coverage. |
| `diabetes_prevalence_pct` | Recorded health need | Longer-range planning research | Adult age-adjusted comparative prevalence; confirm definitions and population coverage. |
| `cancer_incidence_per_100k` | Recorded health need | Longer-range planning research | Crude annualised rate; affected by age, detection, and registry completeness. |
| `mortality_per_1000` | Outcome and safety check | Monitor outcomes alongside pressure and access | Crude all-age annualised rate; age composition affects comparisons. |
| `excess_mortality_per_100k` | Population-level safety/outcome signal | Monitor divergence from expected deaths | Validate expected baseline, reporting completeness, and time alignment before interpretation. |

The source dataset states that quarterly movement is not designed to include winter seasonality. That is a material limitation for respiratory illness and any seasonal resource-planning claims.

### D. Annual workforce measures

`doctors_per_1000`, `nurses_per_1000`, `vacancy_rate_pct`, `burnout_index`, and `international_recruit_pct` describe annual workforce survey measures. Use them to contextualize capacity and identify questions for local workforce review. With only seven annual observations (2018-2024), do not promote near-term forecasts without materially better data and validation.

For actionable workforce planning, request funded and filled posts by role/specialty, staff hours, vacancies and vacancy duration, turnover, sickness absence, overtime, deployment, and recruitment lead times. Protect staff wellbeing as an outcome, not just an input into throughput.

## Product information architecture

### 1. Overview: outcome and forecast briefing

Purpose: orient an authority to current demo evidence and the expected planning question.

Show:

- Dataset source/status, time period, last update, and simulated/live label.
- One short briefing statement tied to patient access, service capacity, supplies, or avoidable waste.
- Existing validated-for-demo forecasts first: elective waits, ED four-hour performance, and ICU occupancy.
- Latest observed value, forecast horizon, uncertainty range, and comparison baseline.
- One sentence on what decision the measure may inform.
- A clear split between observed data, forecasts, scenarios, and proposed actions.

Do not state that the dashboard tracks achieved outcomes unless the relevant outcomes are directly represented and regularly refreshed.

### 2. Key findings: explain signals with relevant context

For each highlighted finding:

1. State the observed change or forecast signal and the period.
2. Show the geographic level and number of records/countries represented.
3. Add the relevant context, such as income group or healthcare model, only when it helps interpret the signal.
4. Explain the decision question it raises.
5. State a practical next step as an option for local review.
6. Show a safety, equity, or data-quality caveat when relevant.

Context filters should be optional and should never silently overwrite the WHO-region context or change the denominator without labeling it.

### 3. Detailed Analysis: planning and comparison

Organize around user decisions rather than a list of technical fields:

- **Patient access:** elective waiting, ED timeliness, treatment activity when available.
- **Capacity and flow:** ICU occupancy, beds, length of stay, readmission, and future staffed-capacity data.
- **Workforce:** annual measures now; operational workforce details when integrated.
- **Essential supplies:** current procurement backtest with explicit assumptions; future item-level demand and stock views when data exists.
- **Avoidable waste and sustainability:** current modeled bed-day, waste, and emissions scenarios; measured facility and supply-chain data in later deployments.
- **Health needs and safety:** respiratory illness, disease records, mortality, and readmissions, with reporting limitations.

Retain the sticky WHO-region filter. If income group or healthcare model filters are added, present them as separate comparison controls and show the selected cohort and count. Country-level comparisons should not imply regional detail where none exists.

### 4. Data & Integrations: configure the evidence contract

This page should eventually answer: what data does Oikonomia need, what will it calculate, and how will the user know whether the result is safe to use?

#### Dataset onboarding

1. Choose a use case or planning outcome, initially post-pandemic recovery.
2. Map source systems to canonical entities and measures.
3. Configure geography and time grain, such as facility, health region, country, quarter, or month.
4. Define measure metadata: display name, field, unit, numerator/denominator, aggregation, direction, baseline, target, acceptable range, and owner.
5. Define quality and safety indicators that must be monitored alongside the target.
6. Validate schema, units, duplicate keys, missingness, date coverage, and geographic joins.
7. Preview aggregated results and compare them with source totals.
8. Confirm provenance, synthetic/real status, data-use permissions, refresh cadence, and accountable data owner.
9. Run a dry analysis and publish only after validation warnings are reviewed.

#### Required configuration concepts

- **Outcome:** the result the authority wants to improve, e.g. completed treatments, waiting time, or timely emergency care.
- **Measure definition:** numerator, denominator, unit, inclusion/exclusion, and direction of improvement.
- **Target:** desired value and date, plus target source and rationale. Targets must not be inferred automatically from the synthetic cohort.
- **Baseline:** comparison period and logic, with baseline recalculation policy.
- **Geography:** stable codes and parent/child hierarchy.
- **Population and weighting:** chosen denominator and when population weights apply.
- **Context:** income group, healthcare model, and other classifications with source, as-of date, and caveat.
- **Resource constraints:** staffed capacity, workforce, supply, budget, lead times, and service-level requirements.
- **Safety/equity guardrails:** measures that must not worsen while pursuing the main target.
- **Forecast/scenario settings:** horizon, assumptions, uncertainty, calibration, and approval state.
- **Data governance:** access roles, audit trail, data retention, personal-data handling, and security ownership.

Healthcare model and income group should be stored as **context metadata** with provenance, not as user-configurable outcome targets. The current editorial model mapping should allow multiple labels or an “other/mixed/unknown” value in a real system; avoid requiring every country to fit exactly one model.

### 5. Suggested next steps: evidence-to-review loop

Suggestions should be generated from the measure, threshold, scope, and evidence, not from a single composite strain score. Each suggestion should include:

- Triggering finding and data period.
- Relevant observed and forecast measures.
- Context used and its source.
- Proposed review action, not an automatic allocation command.
- Expected direction of change and how it will be measured.
- Safeguards, such as no deterioration in readmissions, mortality, access equity, or stock availability.
- Data required to approve or reject the option.
- Review date and accountable owner.

Example pattern: “Forecast waits remain above the selected recovery target in these regions. Review waiting-list size, staffed specialty capacity, cancellations, workforce availability, and safety outcomes before considering a capacity change.”

### 6. Tracking and reallocation

The future workflow should support periodic review:

1. Set a target with its source and baseline.
2. Record an authority-approved intervention or resource decision.
3. Record the expected effect, assumptions, and review date.
4. Compare subsequent observed outcomes with the target and prior forecast.
5. Show whether access improved while safety, equity, and essential supply measures remained acceptable.
6. Explain material forecast error or missing data.
7. Reassess the intervention and resource allocation with a human decision-maker.

This requires actual activity and decision logs. The current data is not sufficient to measure causal impact or prove that a resource shift caused an outcome.

## Forecast and comparison implications

The recent exploratory screen on the simulated data found:

- Length of stay and 30-day readmission are reasonable next candidates for a deeper forecast-validation phase.
- Respiratory illness is only a short-horizon experiment until real seasonal surveillance is available.
- Disease indicators may warrant longer-range research, but are not ready for operational allocation.
- Workforce and mortality forecasts should not be added based on the current annual data and weak screening results.
- Bed-days and consumables remain scenarios until there are activity, staffed-bed, and item-level stock/consumption records.

Income group and healthcare model should be tested as **forecast diagnostics**:

- Compare error, interval coverage, and bias by group, with sample counts.
- Check whether adding contextual predictors improves out-of-time performance compared with the same model without them.
- Do not assume improvement merely because the model currently includes the fields.
- Avoid conclusions for one-country groups and small or imbalanced samples.
- Where group performance differs, disclose limitations and review data quality and calibration before broader use.

No contextual field should change resource allocation automatically. Any eventual optimization needs a clearly defined objective, constraints, uncertainty treatment, equity criteria, and human approval.

## Data gaps to close against the relevance test

### Measure whether more patients are served

- Completed treatments/procedures and unique patients served.
- Admissions, emergency attendances, arrivals, discharges, and referrals.
- Waiting-list size and waiting-time distribution.
- Cancellations, delayed discharges, and unmet demand.
- Case mix, service type, and clinically meaningful outcome definitions.

### Keep essential supplies available and reduce avoidable waste

- Item/product identifier and clinical criticality.
- Inventory on hand, consumption, orders, deliveries, stockouts, substitutions, returns, expiry, and wastage.
- Supplier lead time, reliability, minimum order quantities, and budget/pricing.
- Measured waste by category and safe reuse options where applicable.

### Plan capacity and workforce safely

- Staffed/open beds, beds by specialty, occupancy, surge capacity, and operational closures.
- Workforce by role and specialty: funded/filled posts, shifts/hours, vacancies, sickness, turnover, overtime, and skill mix.
- Readmissions, mortality, complications, patient safety, and patient experience.
- Equity breakdowns across relevant populations and geographic areas.

### Support a future disease/outbreak configuration

- Case definitions and reporting date.
- Testing volumes, positivity, admissions, severity, and outcomes.
- Treatment access, adherence/completion, and service coverage.
- Disease-specific workforce, supply, and capacity requirements.
- Surveillance completeness and reporting delay.

## Proposed implementation phases

### Phase 0: Field registry and evidence labels

**Goal:** make current data understandable without changing calculations.

- Create a canonical field catalog with role, definition, unit, grain, source, status, caveat, and decision relevance.
- Mark fields as observed, modeled, assumed, forecast, or reference context.
- Add visible synthetic-data and fictional-region notices to relevant views.
- Document existing aggregations, including population weighting and simple country means.
- Audit each displayed metric against the three relevance outcomes.

**Exit criteria:** every visible metric has a definition, period, aggregation level, evidence type, relevance link, and caveat.

### Phase 1: Contextual comparisons in the prototype

**Goal:** let users interpret comparisons with income group and healthcare model.

- Add metadata to country profiles and optional comparison filters.
- Display counts and member countries for each group.
- Show healthcare model as editorial, simplified, and potentially mixed.
- Prevent one-country cohorts from being presented as robust group evidence.
- Add group-aware forecast error diagnostics, not automatic model or allocation changes.

**Exit criteria:** filters preserve the WHO-region context, comparisons show denominators, and explanatory text avoids causal claims.

### Phase 2: Outcome-oriented briefing and measures

**Goal:** connect signals to health-system goals and authority decisions.

- Group the Overview and Detailed Analysis by access, capacity/flow, workforce, supplies, waste/sustainability, and health needs/safety.
- Define targets and baselines only when their provenance is clear.
- Use actual activity data for “patients served” measures when available.
- Pair throughput measures with quality, safety, and equity safeguards.

**Exit criteria:** every priority shows the outcome, evidence, decision question, next review step, and safeguard.

### Phase 3: Deeper forecasting and scenario validation

**Goal:** promote only useful, validated candidate measures.

- Run rolling-origin and horizon-specific tests for length of stay and readmissions.
- Test respiratory measures against seasonal and surveillance-informed baselines when appropriate data exists.
- Evaluate forecast calibration and subgroup bias by geography, income group, and healthcare model.
- Add forecast intervals and clear backtest summaries.
- Keep scenarios separate and run sensitivity analysis on their assumptions.

**Exit criteria:** candidate forecasts beat relevant baselines on held-out periods, uncertainty is calibrated, subgroup performance is understood, and users can explain what decision the forecast supports.

### Phase 4: Data onboarding and measure configuration

**Goal:** support a new health-system dataset without hardcoded assumptions.

- Extend the API/schema beyond the current fixed five-table CSV upload where justified.
- Add mapping and validation for outcomes, resources, dimensions, and context.
- Support measure definitions, targets, thresholds, and units with versioned metadata.
- Validate the uploaded dataset and present warnings before it is selected for analysis.
- Connect registered dataset selection to the frontend, which currently continues to display its bundled snapshot.
- Define authentication, authorization, privacy, audit, retention, and deployment requirements before live data use.

**Exit criteria:** an authorized user can configure and validate a dataset, understand how fields map to measures, and see results only after an explicit selection.

### Phase 5: Review and resource-reallocation workflow

**Goal:** support a traceable human decision loop.

- Set desired outcomes and resource constraints.
- Present options with assumptions and expected effects.
- Capture human approval, rationale, assigned owner, and review date.
- Track actual outcomes and safeguards.
- Reassess whether to continue, adjust, or reverse a resource decision.

**Exit criteria:** the product records decisions and outcomes but never reallocates resources autonomously.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Synthetic outputs mistaken for real performance | Persistent labels, dates, and fictional-region caveats; do not use country examples as real claims. |
| Context groups become implicit rankings | Show group purpose and counts; prohibit causal language and allocation rules based on group membership. |
| Small group sizes produce misleading averages | Suppress or qualify group summaries below an agreed minimum; always show sample counts. |
| Bed or hospital counts mistaken for operational capacity | Label them structural/derived; require staffed/open capacity before capacity allocation. |
| Throughput targets undermine safety or equity | Pair access/throughput measures with readmission, mortality, quality, and equity guardrails. |
| Waste reduction creates stockouts | Require essentiality, on-hand inventory, lead times, service-level targets, and stockout monitoring. |
| Recorded disease rates reflect detection more than true need | Show diagnostic/registry coverage and surveillance quality; do not equate lower recorded prevalence with lower need. |
| Contextual model features encode bias | Test subgroup error and bias, compare with/without context features, and document intended use. |
| Configurable measures create inconsistent definitions | Version definitions and units, require validation and an owner, and record change history. |
| Sensitive operational data is exposed | Establish least-privilege access, secure transport/storage, audit, retention, and governance before live integration. |

## Acceptance criteria for integrating the current fields

- Income group and healthcare model are available as labeled context, not hidden performance weights.
- Healthcare model is marked editorial/simplified and allows mixed, unknown, and updated classifications in the future schema.
- Every comparison displays the period, geographic level, cohort size, aggregation/weighting, and relevant caveats.
- `area_type`, `population_thousands`, fictional region names, and derived hospital counts are clearly identified as simulated limitations.
- Current quarterly and annual fields are grouped by their role and linked to at least one decision question.
- Forecasts, observations, scenarios, and assumptions are visually and textually distinct.
- No score or contextual field directly triggers a resource shift.
- Access or throughput improvements are reviewed alongside safety, quality, and equity.
- Procurement or waste improvements are reviewed alongside essential stock availability.
- Method is updated with every change to fields, calculations, forecasts, comparisons, targets, or assumptions.
- The upload flow makes clear whether an uploaded dataset is merely registered or is actually selected and driving dashboard results.

## Out of scope for this integration plan

- Building the full configurable health-outcomes platform.
- Adding HIV, Ebola, Lassa fever, or other disease-specific dashboards without the required validated data.
- Automatically optimizing or reallocating budgets, staff, beds, or supplies.
- Treating synthetic performance values, fictional subregions, or derived hospital counts as operational evidence.
- Promoting a candidate forecast to the live UI based only on the exploratory screening results.

## Repository references

- `DATA_DICTIONARY.md`: field definitions, data grain, simulated-data caveats, country groupings, and fictional region construction.
- `FORECASTS_FIRST_REVIEW.md`: existing targets, candidate forecast screen, assumptions, and prototype relevance test.
- `healthcap/config.py`: forecast targets and scenario assumptions.
- `healthcap/forecast.py`: forecasting features, fitting, backtesting, and rollups.
- `healthcap/data.py`: data schema, validation, and geographic aggregation.
- `frontend/src/pages/DataIntegrationsPage.tsx`: current API health check and dataset upload prototype; uploaded data is not yet selected in the Overview.
