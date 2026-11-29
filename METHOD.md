## Data

- Five tables (country, date, health_system, health_performance, workforce): 212 fictional regions in 32 countries, 2018 Q1 to 2024 Q4. **All performance, workforce and spending figures are synthetic.**
- No missing values were found in any table.
- **Country value** = population-weighted mean of its regions (weight: `population_thousands`).
- **Overall value** = simple mean across the 32 countries, so each country counts once.
- **Phases** come from `date.pandemic_phase`: Pre-Pandemic 2018 Q1 to 2020 Q1, Acute 2020 Q2 to 2021 Q3, Recovery 2021 Q4 to 2022 Q4, Post 2023 Q1 to 2024 Q4.
- **UK vs EU**: the EU group is the 10 countries with `is_eu_member = TRUE`. The UK is not an EU member.

## Headline measures

| Measure | Formula |
|---|---|
| ICU shock | mean ICU occupancy in the Acute phase − mean in the Pre-Pandemic phase |
| Backlog rise | mean elective wait 2021 − mean 2019 (calendar years) |
| "Similar rise" | country rise within ±3 weeks of the median rise |
| Share of backlog reversed | (peak annual wait 2020-24 − 2024 wait) / (peak − 2019 wait) |
| ED low point | quarter with the lowest all-country mean of `ed_4hr_pct` |
| Respiratory return | first quarter from 2021 Q4 at or below the Pre-Pandemic mean |
| Vacancy vs burnout | Pearson r across all 1,484 region-survey years |
| Burnout change after 2022 | burnout 2024 − burnout 2022 |

## Models

**Strain score (early warning).** For 2024, each region gets a z-score on ICU occupancy, ED 4-hour % (reversed), elective wait, vacancy rate and burnout. The strain index is the mean of the five z-scores, rescaled to 0-100. K-means (k = 3) groups regions into Resilient, Stretched and Under strain. The *main driver* is the variable with the largest z-score. The history view z-scores every year against the 2018-19 baseline.

**Forecasts.** These use direct multi-horizon gradient boosting (`HistGradientBoostingRegressor`), with one global model per target (elective wait, ED 4-hour %, ICU occupancy) and horizon (1-4 quarters), trained across all regions.
- **Prediction:** the model predicts the change from the current quarter.
- **Features:** current levels and 1- and 4-quarter changes of 8 indicators; the gap to the region's 2019 level; spend; income group; healthcare model; the latest staff survey; and the quarter index.
- **Backtest:** train on targets up to 2023 Q4, forecast 2024 Q1-Q4 for all 212 regions, and compare mean absolute error (MAE) with a naive "no change" forecast.
- **Intervals:** 80% intervals = forecast ± 1.28 × backtest error SD.

**Efficiency (DEA).** Input-oriented data envelopment analysis with variable returns to scale (BCC), on 2023-24 country means. Inputs: spend per person, doctors, nurses and beds per 1,000. Outputs: ED 4-hour %, 100 / elective wait, 100 − readmission %.

**Drivers test (a null result).** A gradient-boosting model of elective waits (2022-24) on spend, beds, length of stay and workforce, validated with whole countries held out (GroupKFold), had a mean R² below 0. Structural resourcing does not predict which countries recovered in this scenario, so we do not claim drivers.

## Supplies, waste and carbon (modelled, not observed)

The dataset has no supply or procurement records, so these figures are modelled from bed activity:

- beds = `beds_per_1000` × population (thousands)
- general bed-days = beds × (1 − ICU share) × 91.25 × general occupancy
- ICU bed-days = beds × ICU share × 91.25 × ICU occupancy

Assumptions, all editable in the app:

| Assumption | Value | Source |
|---|---|---|
| General occupancy | 85% | assumption |
| ICU share of beds | 4% | illustrative |
| CO₂e per inpatient bed-day | 37.9 kg | UK acute trust, BMJ Innovations (2025) |
| CO₂e per ICU bed-day | 138 kg | Prasad et al., Int J Life Cycle Assess (2021) |
| Waste per bed-day | 5.5 kg | Prasad et al. (2021) |
| Consumables | 20 units per bed-day | illustrative basket |

**Capacity scenario.** Bed-days freed = bed-days × (LOS cut / current LOS + max(readmission − target, 0) / 100), holding first admissions fixed. Equivalent beds = freed bed-days / (365 × occupancy).

**Procurement backtest (2024).** Two ordering rules are scored against actual 2024 use:
- **Rule of thumb:** order 2023 use + 10%.
- **Forecast-led:** order forecast 2024 use plus safety stock of z(95%) × forecast error. ICU error is treated as fully correlated across quarters; the bed stock uses its year-on-year spread and the mean 2022→23 trend.

Over-ordering = order − actual, where positive. Shortfall = actual − order, where positive.

## Caveats

- Synthetic data: the patterns are the scenario's, not the real world's.
- Correlations do not show cause.
- Crude disease rates are not age-standardised (diabetes is the exception).
- "Recorded" incidence reflects diagnostic capacity as well as disease.
- Supply, waste and carbon figures are scenario estimates whose size depends on the stated factors.
