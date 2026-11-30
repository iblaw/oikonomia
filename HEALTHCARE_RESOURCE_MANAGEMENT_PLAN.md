# Oikonomia: Healthcare Resource Management Roadmap

## Status and purpose

**Status: partner-aligned implementation roadmap.** The product direction and staged approach are agreed. Use-case-specific choices, live data integrations, and real resource movements still require their explicit phase gates and approvals. This roadmap does not authorize live resource allocation or patient-to-patient trading.

**Implementation update:** the partner selected essential supply availability as the first primary outcome. The prototype maps current synthetic data into the five portfolio lenses and shows a quarterly hospital-pressure and modelled consumable-demand outlook from the existing 2024 history and 2025 forecast. This is not a current forecast and does not predict actual facility stock. The Materials portfolio includes a browser-local form for recording supply needs and surplus, but entries are not shared across facilities and do not trigger matching or stock movement. No real inventory is integrated and no operational outcome is measured.

The proposed direction is to help health authorities plan, coordinate, and review healthcare resources so that health systems can:

1. Serve more patients safely and equitably.
2. Keep essential supplies available where they are needed.
3. Reduce avoidable waste without reducing necessary care.

The product should help a decision-maker connect needs, resources, options, approvals, and measured results. It should not imply that a forecast or score proves an intervention will work.

## Product recommendation

This is a strong direction for Oikonomia, with one important boundary: start as a **health-authority planning and coordination tool**, not as an open marketplace for medical goods.

Organize the system around three resource portfolios:

- **Manpower:** workforce availability, skill mix, workload, vacancies, wellbeing, and safe capacity.
- **Materials:** essential supplies, inventory, utilization, procurement, redistribution, expiry, and waste.
- **Money:** health spending, budgets, cost per person or service, financing and insurance context.

Then connect these portfolios to two decision lenses:

- **Demand and health need:** patient activity, waiting lists, disease burden, outbreaks, demographics, and service access.
- **Impact, recovery, and safeguards:** patients served, access and quality, supply availability, equity, safety, and avoidable waste.

Manpower, Materials, and Money are not three independent scorecards. They are constrained resources that should be reviewed together against expected health needs and outcomes. Money is not a substitute for clinical value; workforce wellbeing is not simply a productivity input; low inventory is not success if it creates stockouts.

## Product promise and decision loop

For each planning question, Oikonomia should make it possible to:

1. Select the population, service, geography, and planning period.
2. Review observed need, demand, activity, and outcomes.
3. See relevant manpower, materials, and money, including data freshness and uncertainty.
4. Identify gaps, imbalances, and operational constraints.
5. Compare realistic options and their expected benefits, risks, and trade-offs.
6. Route a proposed decision to an accountable human for review and approval.
7. Record what was approved, by whom, why, and when it will be reviewed.
8. Compare actual results with the baseline and expected results.
9. Continue, adapt, or reverse the intervention based on evidence.

Every suggested action should state the evidence behind it, what additional local information is needed, the safeguards to monitor, and who is responsible for a decision. A recommendation is a prompt for review, not an instruction to move staff, supplies, or funding automatically.

## Proposed information architecture

Keep the current Overview as a cross-resource briefing, then provide focused views for the resource and outcome domains. These are working labels; confirm them with the partner before changing navigation or building new routes.

### Overview: outcomes and resource balance

- Selected health outcome or recovery objective.
- Current status, baseline, target, time period, and source status.
- Priority demand signals and populations or services to review.
- Manpower, Materials, and Money summaries relevant to the selected objective.
- Potential constraints or mismatches, with evidence confidence.
- A small set of review options with safeguards and ownership.
- Clear distinction between observed results, forecast, scenario, and approved action.

### Manpower

Organize current workforce information around whether the right capability is safely available where care is needed.

**Candidate measures**

- Staff by role, specialty, location, shift, and skill mix.
- Funded, filled, vacant, and temporarily unavailable posts.
- Staffed capacity and service hours, not only physical beds or headcount.
- Workload relative to activity, overtime, sickness absence, and turnover.
- Burnout or wellbeing survey measures, with cadence and respondent coverage.
- Training, credentialing, and role restrictions where appropriate.

**Current prototype fit**

The bundled dataset has annual doctors and nurses per 1,000 people, vacancy rate, burnout index, and international recruitment rate. These can support a clearly labelled, high-level workforce context view. The limited annual history is not sufficient for operational shift planning, facility rosters, or reliable short-term workforce forecasts.

**Guardrails**

- Treat burnout and wellbeing as workforce outcomes and safety signals, not merely as a lever to extract more productivity.
- Do not infer individual performance or make employment decisions from aggregate measures.
- Pair activity and capacity metrics with staff safety, quality, and equitable distribution.

### Materials

Organize material planning around essential availability and responsible use, not simply reducing orders or inventory.

**Candidate measures**

- Product identifier, category, clinical criticality, unit, approved substitute, and storage requirements.
- On-hand, usable, reserved, allocated, in-transit, and quarantined quantities.
- Consumption and utilization by service, facility, and time period.
- Orders, supplier, purchase price, lead time, delivery reliability, and minimum order quantity.
- Stockout quantity and duration, fill rate, backorders, substitutions, and emergency purchases.
- Lot or batch, expiry date, recall status, damage, returns, and write-off reason.
- Forecast demand, buffer policy, uncertainty, and forecast error.

**Current prototype fit**

Today’s procurement and consumables views are modeled scenarios and backtests derived from bed-days and assumed use. They do not represent actual items, warehouse inventory, facility stock, or real purchasing. Keep them explicitly illustrative until those records are integrated.

**Guardrails**

- Optimize for a clinically approved service level on essential items, not minimum inventory.
- Model demand uncertainty, supplier disruption, lead times, expiry, and buffer stock.
- A displayed surplus is not transferable until its usable condition, ownership, location, expiry, restrictions, and local approval are confirmed.

### Money

Organize financial planning around whether resources are funded and affordable for the chosen care objective, and what trade-offs are visible.

**Candidate measures**

- Approved budget, committed spend, actual expenditure, forecast spend, and variance.
- Spend by service, facility, resource category, supplier, and period.
- Spend per person, encounter, completed treatment, or other explicitly defined unit.
- Funding source and payment mechanism at a suitably aggregated level.
- Insurance coverage, benefit design, reimbursement, and payer mix where lawful and relevant.
- Out-of-pocket burden and access barriers where reliable, privacy-protected data exists.
- Cost of procurement, storage, transfers, emergency sourcing, expiry, and disposal.

**Current prototype fit**

The bundled health-spend-per-capita figures are simulated country-level context. They are not facility budgets, claims, insurance coverage records, or evidence that higher or lower spending caused a particular outcome.

**Guardrails**

- Distinguish health-system financing and aggregate coverage from an individual patient's policy or claim.
- Keep personal financial and insurance data out of the initial prototype.
- Do not equate lower spend with better performance. Show cost alongside access, quality, safety, equity, and service volume.
- Record currency, price year, inflation treatment, source, and aggregation method.

### Demand and health need

Demand helps explain what resources may be needed. It must not be inferred from a single disease rate or treated as a complete picture of need.

**Candidate signals**

- Referrals, arrivals, admissions, waiting lists, completed care, cancellations, and unmet demand.
- Disease incidence or prevalence, severity, complications, and relevant demographic structure.
- Respiratory or outbreak surveillance, testing volume, positivity, admissions, and reporting delay.
- Population size, age profile, geography, access barriers, and service coverage.

**Use of current fields**

Cardiovascular prevalence, diabetes prevalence, cancer incidence, and respiratory illness can provide context or motivate further investigation. Their definitions and adjustment differ. Recorded disease levels are affected by diagnostic access, surveillance, age structure, and reporting completeness. Do not treat them as equivalent measures or interpret a lower recorded rate as lower need without those checks.

**Future disease use cases**

HIV, Ebola, Lassa fever, or another priority outcome should be configured as a distinct use case with disease-specific definitions, data feeds, care pathways, safeguards, time horizons, and validation. Reusing the same generic indicators under a new disease label would not be sufficient.

### Impact, recovery, and safeguards

Use outcome measures to assess whether a planning choice is helping, not to promise impact in advance.

**Primary relevance measures**

- **Serve more patients safely:** completed treatments or episodes, unique patients where de-duplication is valid, access and waiting-time distribution, cancellations, and unmet need.
- **Keep essential supplies available:** item-level fill rate, stockout days, critical-item availability, substitutions, and demand met on time.
- **Reduce avoidable waste:** expiry and write-off value/quantity, unusable surplus, avoidable disposal, and measured clinical waste where definitions exist.

**Required balancing measures**

- Readmissions, mortality, complications, patient safety, and patient experience.
- Staff wellbeing, overtime, sickness absence, and turnover.
- Equity of access and outcomes across relevant groups.
- Quality and completeness of the underlying data.

Show these outcomes separately with their own definitions and provenance. Do not collapse them into one opaque success score. Throughput gains count only when appropriate safety, quality, and equity measures remain acceptable.

## Resource redistribution: a safe sequence

The idea of facilities sharing available supplies is promising and closely aligned with reducing avoidable waste while protecting availability. It should be designed as a **controlled inter-facility transfer workflow** with traceability and approvals, not a public peer-to-peer marketplace.

### First prototype: simulated facility-to-facility transfer

Use clearly fictional data to demonstrate the workflow without moving real stock:

1. A facility records an item-level shortage or request, quantity, required-by date, and service impact.
2. Another facility may list eligible surplus with usable quantity, lot or batch, expiry, storage conditions, and location.
3. The system checks basic compatibility and flags missing information. It must not make the clinical eligibility decision.
4. An authorized materials or pharmacy lead at both facilities reviews and approves the proposed transfer.
5. A receiving facility confirms dispatch, transport conditions where applicable, receipt, quantity, condition, and acceptance.
6. The inventory ledger records the transfer and reconciles each facility’s stock.
7. The system tracks whether the transfer prevented a stockout, avoided expiry, or reduced emergency purchasing.

For a demo, user roles and approvals can be simulated. The UI must label that no actual inventory is being reserved or moved.

### Later real-facility pilot

Before enabling real transfers, agree on:

- Participating organizations and accountable inventory owners.
- Item categories that may be transferred, and explicit excluded categories.
- Clinical equivalence, storage, cold-chain, expiry, recall, packaging, and chain-of-custody rules.
- Who pays transport and how ownership, cost, liability, and accounting are handled.
- Authorization, audit, dispute, incident, and recall procedures.
- System integration, stock reconciliation, privacy, security, and service-level expectations.
- A small, measurable pilot with a stop condition and human approval at every transfer.

Begin with a limited set of non-patient-specific items that the relevant authority explicitly approves for transfer. Eligibility must be set by local clinical, pharmacy, procurement, and regulatory governance, not guessed by the product team.

### Patient-owned unused materials: separate, later decision

Do not include direct patient-to-patient sale or donation in the initial scope. Medical products can be prescription-only, patient-specific, opened, contaminated, temperature-sensitive, recalled, or otherwise legally restricted. A digital listing cannot establish safe condition, lawful ownership transfer, or suitability for another patient.

If stakeholders want to address unused items, first investigate an **authorized return or take-back pathway** operated by a licensed provider, health authority, pharmacy, supplier, or other locally approved organization. Any reuse or redistribution must be limited to categories and processes explicitly permitted by local law and clinical governance. Patient privacy, consent, product traceability, storage, quality inspection, liability, reimbursement, fraud, and safeguarding need review before even a pilot is proposed.

The initial product should not facilitate the resale of medicines or opened/used clinical supplies. This is a risk boundary for the roadmap, not a claim that every jurisdiction has identical rules.

## Data readiness and measurement contract

Each measure used in a decision should have a defined record including:

- Name, purpose, resource/outcome role, and relevant planning question.
- Data source, owner, permission basis, refresh cadence, and last updated time.
- Entity and grain: patient, product, staff role, facility, health region, country, day, month, or quarter.
- Numerator, denominator, unit, inclusions, exclusions, and direction of improvement.
- Geographic and time aggregation method, including weighting.
- Status: observed, reference context, derived, modeled, assumed, forecast, or scenario.
- Missingness, validation results, uncertainty, known bias, and caveat.
- Baseline, target and target source where agreed, owner, review date, and safeguards.

Do not mix data grains silently. Facility inventory is a point-in-time operational record; expenditure may be monthly; workforce wellbeing may be an annual survey; disease prevalence may be a slow-moving estimate. Their freshness and uncertainty should remain visible when they are brought into one briefing.

## Proposed delivery roadmap

The phases below are a proposal, not a commitment to implement every capability. Revisit priorities after the partner discussion.

### Phase 0: Partner alignment and scope

**Purpose:** agree what problem Oikonomia is solving first.

- Select one primary user and their authority, budget, and decision rights.
- Agree the first planning question and geography.
- Confirm which of the three relevance outcomes is primary for the first demonstration, and which are safeguards.
- Decide whether the project remains a post-pandemic recovery prototype or changes its initial use case.
- Review the facility transfer concept separately from patient-owned goods.
- Record out-of-scope decisions and partner approval.

**Exit check:** both partners can describe the first user, decision, evidence required, and what the prototype will not do.

### Phase 1: Product model and evidence audit

**Purpose:** map current fields into the new portfolio structure without implying new data exists.

- Create a field registry for Manpower, Materials, Money, Demand, and Impact.
- Map every current field to its role, unit, grain, source, status, and limitation.
- Identify which prototype outputs are simulated, modeled, assumed, or forecast.
- List missing data for actual patient activity, item stock and use, spending, insurance, and transfer operations.
- Define the three primary outcomes and balancing measures for the first use case.
- Update the Method page or documentation when definitions or calculations change.

**Exit check:** every shown measure has a clear definition and can be traced to source data or an explicitly marked assumption.

### Phase 2: Resource portfolio prototype

**Purpose:** demonstrate the intended product structure using the current simulated data.

- Add a cross-resource summary to Overview.
- Organize existing workforce data under Manpower, modeled procurement/supply outputs under Materials, and simulated health spending under Money.
- Put disease indicators under Demand and health need, with their different definitions and reporting caveats.
- Put scenario and recovery measures under Impact, clearly distinguishing estimates from measured outcomes.
- Allow drill-down by existing geography without implying the fictional subregions are real facilities.
- Use sample data and explicit demo labels where an area has no usable source data.

**Exit check:** users can tell what is known, what is estimated, what is missing, and what decision a portfolio view supports.

### Phase 3: Decision and outcome tracking prototype

**Purpose:** demonstrate a complete, human-reviewed planning cycle.

- Let the user define a planning objective, baseline, time horizon, and target source.
- Present evidence-backed options with cost, workforce, material, demand, and safety implications.
- Capture a proposed action, reviewer, approval status, rationale, owner, and review date.
- Show expected measures separately from subsequently observed measures.
- Include a review state to continue, adjust, or stop an intervention.
- Use fictional records; do not make real-world recommendations from synthetic outputs.

**Exit check:** a reviewer can trace an option from evidence through approval to a result review.

### Phase 4: Materials transfer simulation

**Purpose:** test whether the controlled facility transfer workflow is useful and understandable.

- Prototype shortage requests, offers, compatibility checks, approvals, dispatch, receipt, and ledger reconciliation.
- Use fake facilities, products, quantities, and users.
- Show item status, expiry, traceability, eligibility warnings, and pending approvals.
- Do not integrate payment or allow patient-to-patient listings.
- Test workflow with facility procurement, pharmacy, logistics, and clinical stakeholders.

**Exit check:** users understand that the prototype records a simulated transfer and that all real transfers require local policy and human approvals.

### Phase 5: Data integrations and governance

**Purpose:** prepare a limited operational pilot only if the partner and data owners approve.

- Select a real dataset and named data steward for each portfolio.
- Define identity, roles, permissions, audit logs, retention, incident response, and security ownership.
- Establish data quality and reconciliation checks against source systems.
- Integrate one resource area at a time; do not blend unverified feeds into a single score.
- Keep patient-level data out unless the exact workflow requires it and a privacy/legal assessment approves it.
- Test refreshed data, corrections, missing periods, and source outages.

**Exit check:** users can verify source, freshness, permissions, aggregation, data quality, and whether a number is safe to use for its intended purpose.

### Phase 6: Small supervised pilot and evaluation

**Purpose:** learn whether the product improves decisions and outcomes in a defined setting.

- Select a small number of facilities and one approved resource flow.
- Capture a baseline period and define evaluation design with domain experts.
- Use a human approval process and documented rollback/stop criteria.
- Measure time to resolve shortage, critical-item stockout days, expiry/write-offs, and transfer acceptance.
- Track patient service volume and safety signals where the pilot can validly attribute or contextualize them.
- Review equity, workload, costs, and unintended consequences.
- Report findings with limitations; do not claim causality without a suitable design.

**Exit check:** stakeholders decide whether to stop, revise, or expand based on evidence and safety review.

## Prioritization recommendation

For a hackathon or the next prototype cycle, I recommend:

1. **Adopt the resource portfolio framing** in the product story and information architecture.
2. **Use existing simulated data honestly** to demonstrate Manpower, Materials, Money, Demand, and Impact.
3. **Make the outcome loop visible**: need → resource constraint → option → human approval → observed result.
4. **Prototype facility-to-facility material transfers with mock data** only after partner agreement.
5. **Keep patient donation/resale out of the initial build** pending legal, regulatory, clinical, and operational review.
6. **Do not claim live tracking or impact** until the relevant real operational data and evaluation method exist.

This creates a compelling demonstration without suggesting the current dataset can support live purchasing, staffing, insurance, or patient-outcome decisions.

## Success measures for the product itself

Evaluate the product against a small set of user and system measures, in addition to the health-system outcomes:

- Can the intended authority identify where the need or resource gap is, and explain the evidence?
- Can they compare feasible options and understand trade-offs?
- Can an authorized reviewer record and audit a decision?
- Does the workflow reduce the time required to identify and resolve an eligible materials shortage?
- Are critical-item stockouts, expiry, and write-offs monitored together?
- Are decisions accompanied by access, quality, safety, equity, workforce, and cost safeguards?
- Can a user distinguish source observations from forecasts, scenarios, and assumptions?
- Are data freshness and quality adequate for the intended planning cadence?

Adoption, clicks, or generated recommendations alone are not proof that Oikonomia serves more patients, keeps supplies available, or cuts avoidable waste.

## Decisions for the partner discussion

Use these as the agenda for the first review:

1. Do we agree that Oikonomia is primarily a resource-planning and coordination tool for health authorities?
2. Should the initial scenario remain post-pandemic recovery, or should another health outcome lead?
3. Which user makes the first decision, and what decision should the product support?
4. Which outcome is the first success measure: patients safely served, essential supply availability, or avoidable waste? Which are non-negotiable safeguards?
5. Which Manpower, Materials, and Money measures can we actually evidence in the next prototype?
6. Is facility-to-facility transfer the right first redistribution use case?
7. Do we agree patient-to-patient resale is out of scope until licensed, legal, clinical, and privacy review?
8. What will remain simulated for the demo, and how will we label it?
9. What is the smallest prototype we can show and validate with a health authority or facility user?
10. What evidence would make us stop, revise, or invest in a real pilot?

## Existing plans and references

- `RESOURCE_DATA_INTEGRATION_PLAN.md`: field-by-field integration guidance, data gaps, and earlier phases for the current dataset.
- `FORECASTS_FIRST_REVIEW.md`: forecast readiness, candidate measures, and limitations of the simulated-data backtests.
- `DATA_DICTIONARY.md`: dataset grains, definitions, reference classifications, and synthetic-data notice.
- `frontend/src/pages/OverviewPage.tsx`: current executive briefing, regional scope, and overview flow.
- `frontend/src/components/overview/DetailedAnalysisSection.tsx`: current country drill-down and supply, procurement, and environmental scenario views.
- `frontend/src/pages/DataIntegrationsPage.tsx`: current dataset upload and API status prototype; uploaded datasets are not yet selected to drive the dashboard.