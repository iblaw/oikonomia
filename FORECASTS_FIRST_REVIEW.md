# Oikonomia: Forecast-First Dashboard Review

## Purpose

This document summarizes the forecasting capabilities currently in Oikonomia and proposes how a forecast-first dashboard could help WHO regional health authorities plan capacity, workforce, procurement, and sustainability decisions. It is for review before continuing the redesign.

## Important limitation before using forecasts

The bundled dataset is synthetic and was created for a hackathon. Its forecasts end at **2025 Q4**, while the current date is November 2026. These results are useful for reviewing the product concept, but they are not current forecasts and must not be presented as real health-system performance.

Before using the dashboard operationally, refresh it with validated, current data and test the forecasts against real outcomes. Keep the synthetic-data notice visible while using the demo dataset.

## Forecasts currently produced

The forecasting model predicts three measures for each of the next four quarters:

| Measure | Plain-language meaning | Global 2025 Q4 example | Approximate 80% forecast range |
|---|---|---:|---:|
| Elective waiting time | Average time patients wait for planned care | 11.1 weeks | 9.7-12.6 weeks |
| Emergency department performance | Share of patients seen within four hours | 71.9% | 68.4-75.4% |
| ICU occupancy | Share of intensive-care beds in use | 71.0% | 66.3-75.6% |

These are illustrative outputs from the bundled synthetic data. An 80% range describes model uncertainty based on past forecast errors; it is not a guarantee.

### Forecast coverage and accuracy

- The model produces forecasts for 212 health regions and can roll them up to country and WHO-region views.
- The stored forecasts cover 2025 Q1-Q4.
- The stored backtest compares forecasts with a simple “no change” prediction on the 2024 test period.
- Average backtest error was lower than the no-change prediction by 22.7% for elective waits, 27.2% for emergency performance, and 17.2% for ICU occupancy.
- These accuracy figures describe the test on the synthetic dataset. They do not establish expected accuracy on live data.

## Existing scenarios that are not forecasts

Some current outputs can support planning, but should be labelled as scenarios or backtests rather than predictions:

| Output | What it currently estimates | What it does not establish |
|---|---|---|
| Procurement backtest | Compares forecast-based ordering with a “previous year plus 10%” rule using modelled use | It does not predict actual stock, orders, shortages, or expiry for individual products |
| Capacity scenario | Estimates bed-equivalents that could be released if stays were shorter and readmissions lower | It does not predict that the changes will happen or that patients can safely leave earlier |
| Emissions and waste scenario | Estimates potential emissions and waste avoided if released capacity is not reused | It is based on assumed impact per bed-day, not measured facility emissions or waste |
| Strain classification | Identifies areas with high pressure in the supplied data | It is not a forecast of future shortages and is not an automatic funding or staffing formula |
| Efficiency comparison | Compares measured inputs and outputs in the supplied data | It does not prove which intervention will improve performance |

## Other forecasts that may be useful

The source data contains additional measures that could be assessed for forecasting. Availability alone does not mean they are ready for reliable prediction.

| Candidate | Potential decision value | Data currently available | Readiness and caution |
|---|---|---|---|
| Average length of stay | Anticipate bed flow and identify places to review discharge planning | Quarterly history through 2024 Q4 | Test accuracy and safety implications before use |
| 30-day readmission rate | Anticipate return demand and support follow-up planning | Quarterly history through 2024 Q4 | Must be interpreted with case mix and patient outcomes |
| Respiratory illness | Support seasonal capacity and staffing preparation | Quarterly history through 2024 Q4 | Validate seasonality and current local surveillance |
| Staff vacancies and burnout | Flag possible recruitment, retention, or wellbeing pressures | Workforce measures through 2024, generally annual | Short history and annual cadence make a near-term forecast uncertain |
| Doctors and nurses per 1,000 people | Track workforce supply relative to population | Workforce measures through 2024, generally annual | Does not reveal specialty mix, hours, vacancies by role, or distribution of workload |
| Bed demand or bed-days | Support capacity planning using activity forecasts | Beds, occupancy, and related quarterly measures | Requires clear assumptions about staffed beds, occupancy, and case mix |
| Consumable demand | Estimate broad future quantities needed for care | Modelled bed-days and an illustrative consumables-per-bed-day assumption | Not suitable for purchasing decisions without actual item-level use and inventory |
| Disease indicators | Inform longer-term service planning | Cardiovascular, diabetes, cancer, and other indicators in source records | Current executive summaries lack country-level disease comparisons; validate age adjustment, diagnostic coverage, and reporting |
| Mortality and excess mortality | Monitor risks and assess whether service pressure coincides with adverse outcomes | Source performance data includes mortality measures | Validate definitions, completeness, timeliness, and case mix before forecasting |

### Initial forecast-candidate screen

I ran an exploratory backtest using the bundled simulated dataset. For quarterly candidates, the existing global gradient-boosting approach was tested at one-quarter and four-quarter horizons against a no-change forecast. The five rolling cutoffs were 2021 Q4, 2022 Q2, 2022 Q4, 2023 Q2, and 2023 Q4. Each horizon and target has 1,060 region-origin comparisons (212 regions across five cutoffs). Positive percentages mean lower mean absolute error than the no-change baseline; negative percentages mean the model did worse.

| Candidate | 1-quarter error reduction | 4-quarter error reduction | Initial reading |
|---|---:|---:|---|
| Average length of stay | 15.4% | 13.0% | Promising candidate to test next. Could inform bed-flow review, but is not itself a measure of safe extra treatments delivered. |
| 30-day readmission rate | 18.3% | 16.9% | Promising candidate to test next. Pair it with patient outcomes and case mix; do not treat fewer readmissions as guaranteed capacity. |
| Respiratory illness | 13.7% | -28.2% | Limited to a cautious short-horizon experiment. The four-quarter model loses to no-change; seasonal-naive testing did not improve the four-quarter baseline. |
| Beds per 1,000 people | 13.6% | 18.5% | This is a bed-supply measure, not bed demand or staffed capacity. Do not label its forecast as future bed need. |
| Cardiovascular prevalence | 15.5% | 23.4% | Worth a research pilot for long-range planning only. Rates are crude, and diagnosis/reporting coverage may change. |
| Diabetes prevalence | 13.8% | 21.6% | Worth a research pilot for long-range planning only. Validate age adjustment and local reporting before using it to plan services. |
| Cancer incidence | 12.9% | 19.4% | Worth a research pilot for long-range planning only. Recorded incidence depends on diagnostic and registry coverage. |
| Excess mortality | 1.5% | -24.9% | Not ready as a forecast target in this test. Keep it as a carefully defined observed outcome and safety signal. |
| Mortality rate | 4.8% | -22.3% | Not ready as a forecast target in this test. Keep it as a carefully defined observed outcome and safety signal. |

For workforce measures, I compared a per-region linear trend with a no-change forecast using held-out years 2022-2024. The trend did not improve mean absolute error for vacancies (-25.9%), burnout (-65.6%), nurses per 1,000 (-1.7%), or international recruitment (-3.8%). It improved doctors per 1,000 by only 2.8%. With seven annual observations (2018-2024), these are not strong grounds for adding workforce forecasts. Prefer more frequent staffing data, such as filled and funded posts, sickness absence, overtime, turnover, vacancies by role, and recruitment lead time.

### What this screen does and does not establish

- All results above come from the simulated hackathon data. They are model-screening results, not evidence of expected accuracy in a real health system.
- The candidate test compares one model with a no-change baseline across five rolling cutoffs. It is not external validation, a clinical validation, or a full comparison of forecasting methods.
- Only the one-quarter and four-quarter horizons were screened here. Intermediate horizons, forecast interval coverage, performance by country or WHO region, and robustness to missing or delayed data still need testing.
- The next model review should add uncertainty calibration and compare simple seasonal or trend baselines where appropriate, then validate using a held-out period or independent real dataset.
- A reduction in error does not establish that a forecast is useful for action. Each candidate still needs a clear link to patient access, essential supply availability, or avoidable waste, plus patient-safety and equity checks.
- Bed-days and broad consumables remain derived estimates, not direct forecasts: the current data lacks admissions, staffed-bed availability, item-level use, orders, stock, expiry, and shortage history. Keep these as explicitly assumed scenarios until those records are available.

### Recommended order for further work

1. Prototype backtests for length of stay and 30-day readmission, paired with patient-safety and case-mix measures.
2. Test respiratory illness with seasonal baselines and more recent surveillance data before using it beyond a short planning horizon.
3. Keep disease forecasts as research-only until reporting coverage and age adjustment are understood; their potential value is longer-term service planning, not immediate resource allocation.
4. Do not add workforce or mortality forecasts based on these results. Improve the data cadence and definitions first, while continuing to show observed measures where they are decision-relevant.
5. Keep bed demand, bed-days, and consumable quantities as transparent scenarios until operational activity and inventory data support direct forecasts.

## Data needed for stronger resource and SDG 12 decisions

To support responsible consumption and production decisions with evidence rather than assumptions, future data collection should include:

### Procurement and supplies

- Product or item identifier and clinical category
- Actual consumption, orders, deliveries, stock on hand, and stockouts
- Expiry dates, wastage, substitutions, and returns
- Supplier lead times, reliability, and minimum order quantities
- Unit price, contract terms, and budget
- Criticality or clinical substitutability of each item

### Workforce

- Funded and filled posts by role and specialty
- Vacancy duration, turnover, sickness absence, and overtime
- Staff hours, workload, and deployment across facilities
- Recruitment pipeline, training capacity, and time to fill a role
- Comparable measures of staff wellbeing and burnout over time

### Capacity, access, and patient outcomes

- Staffed beds and operational capacity by specialty
- Waiting-list size, waiting-time distribution, referrals, cancellations, and completed treatments
- Emergency arrivals, admissions, discharges, and delayed discharges
- Readmissions, mortality, patient safety, and case-mix information
- Facility-level data that can be compared consistently across time

### Sustainability

- Measured energy, emissions, water, and clinical waste by facility and activity
- Waste by type, treatment route, and avoidability
- Reusable versus single-use product use where clinically appropriate
- Procurement-related emissions and supplier sustainability information

## Priority statement to replace

The current priority headline is too authoritative and combines several unrelated conclusions into one imperative:

> Stabilise the workforce first in United Kingdom (strain rank 1 of 32, main driver: staff vacancies); in parallel, order supplies to forecast (−80% over-ordering) and free about 11,772 beds through shorter stays and fewer readmissions before building new capacity.

Why it should change:

- **“First” implies certainty:** the data identifies a pressure signal, not a proven order of interventions.
- **The patient, workforce, procurement, and capacity claims are mixed:** separate evidence may support different decisions.
- **The action is presented as a direct instruction:** a regional authority needs options and supporting evidence for local review.
- **The “−80%” figure is a backtest result:** it is not a forecast of guaranteed future savings.
- **“Free beds” is a scenario:** the outcome assumes patients leave sooner or return less often and that released capacity is not reused.
- **The synthetic-data context is missing:** these statements should not be shown as current real-world performance.

### Proposed replacement pattern

Use three short, plain-language parts:

1. **Pressure forecast:** “Waiting times are expected to remain above the pre-pandemic baseline.”
2. **Where to investigate:** “United Kingdom is one area with elevated vacancy and burnout signals.”
3. **Options for leaders:** “Consider workforce review, forecast-led purchasing, and discharge planning pilots. Validate each option against local staffing, patient-flow, supply, and outcome data.”

Example global priority:

> Review the next four quarters for rising pressure in elective care and emergency access. The workforce and procurement sections can help authorities prepare resources and reduce avoidable over-ordering, while avoiding claims that one intervention should happen first.

Example regional priority:

> In Europe, review countries with the largest forecast rise in waiting times or ED pressure. Investigate staffing and discharge capacity where pressure may combine. Before changing supply orders or capacity, validate the forecast and test options locally.

Example country priority:

> United Kingdom has a strong workforce-pressure signal and may warrant further review. The next step is to confirm local vacancy, waiting-list, discharge, and patient-outcome data before deciding whether workforce, flow, or procurement action should come first.

## Suggested forecast-first experience

Lead with questions a regional authority can act on:

1. **What may come under pressure next?** Show the next four quarters for waiting times, emergency performance, and ICU occupancy.
2. **Where should we look first?** Rank WHO regions and, after selection, countries or health regions by expected change and uncertainty.
3. **What could leaders consider?** Connect forecasts to possible actions, but mark actions as options for review rather than guaranteed solutions.
4. **What could improve if we act?** Show capacity, procurement, and sustainability scenarios separately from forecasts, with their assumptions visible.

For each measure, explain in plain language:

- What is being measured
- Whether a higher value is better or worse
- What the forecast suggests compared with the latest observed value and a relevant baseline
- The forecast period and uncertainty range
- What decision it may inform
- What important data is missing

## Measure of relevance

Use the authority's ability to **serve more patients safely, keep essential supplies available, and reduce avoidable waste** as the test for whether information belongs in the product and where it appears.

For each finding, forecast, or scenario, make clear:

- Which of these goals it supports and what decision it may inform
- What the data directly shows, and which parts rely on an assumption or model
- Whether a proposed improvement could affect patient safety, care quality, equity, or supply availability
- What local evidence the authority should check before acting

Evidence-backed assumptions are appropriate for this hackathon prototype. Make the assumption visible, explain its data basis, and avoid presenting scenario outputs as guaranteed outcomes. In particular, reducing orders or waste must not be framed as a success if essential supplies become less available.

The Method page should be updated whenever a displayed measure, calculation, model, or assumption changes. A separate redesign pass should make that page easier to follow without removing technical detail or transparency.

## Guardrails for decision support

- Do not label a scenario as a forecast or a forecast as a guaranteed outcome.
- Do not recommend shifting staff, beds, funding, or supplies based on a single score.
- Do not lead with a country or action as certain: use “may need review”, “warrants investigation”, or “could be considered”.
- Replace authoritative combinations such as “Stabilise X first” with separate signals: what may rise, where evidence is strongest, and what options leaders could examine.
- Show forecast ranges and validation results in understandable language.
- Explain the level of aggregation: health region, country, or WHO region.
- Make source data date, synthetic/real status, and important assumptions easy to find.
- Treat SDG 12 as a decision lens: reduce avoidable purchasing and waste while protecting supply availability, care quality, patient safety, and equitable access.

## Sources in this repository

- `healthcap/config.py`: forecast targets, horizons, and scenario assumptions.
- `healthcap/forecast.py`: forecasting method, intervals, and geographic rollups.
- `app/pages/5_Forecasts.py`: existing forecast interface and backtest presentation.
- `healthcap/supply.py` and `healthcap/pipeline.py`: procurement backtest and model pipeline.
- `data/fact_health_performance.csv`: quarterly performance measures.
- `data/workforce.csv`: workforce measures.
- `data/health_system.csv`: health-region characteristics.
- `frontend/src/data/healthcapSnapshot.json`: bundled frontend history and forecast outputs.
- `healthcap/datasets.py`: bundled dataset metadata and synthetic-data notice.
