# HealthCap: serve more patients with fewer supplies and less waste

**10Alytics Global Hackathon 2026 · Health track · SDG 12 (Responsible Consumption and Production)**

HealthCap is a decision tool for health-system boards. It answers three questions across 212 health-system regions in 32 countries (2018-2024):

1. **Who is under capacity strain now?** An early-warning strain score for each region.
2. **Who recovered from the pandemic, and what happens next?** Recovery measures plus 4-quarter forecasts.
3. **How do we serve more patients with fewer resources?** A resource-efficiency frontier, a capacity scenario, and a forecast-led procurement planner that converts activity into supplies, waste and CO₂.

> ⚠️ **Synthetic data.** The dataset was simulated for the hackathon. It does not report the real performance of any country or organisation.

## Key results

| Finding | Number |
|---|---|
| ICU occupancy, pre-pandemic → acute phase | 71.0% → 81.2% (range by country +0.3 to +20.1 pts) |
| ED 4-hour performance low point | 2022 Q3, 63.0% (2019: 79.8%); 0 of 32 countries back to their 2019 level in 2024 |
| Elective wait, 2019 → 2021 | 9.5 → 17.8 weeks; 19 of 32 countries rose by a similar amount (±3 weeks of the 8.0-week median) |
| Who recovered | Sweden, Finland (2022 Q3), Denmark, Germany (2022 Q4), Norway (2023 Q2) back within 0.5 weeks of 2019 |
| United Kingdom | 15.4 weeks in 2024 vs 7.8 in 2019; 2% of the rise reversed; all 12 UK regions "under strain" |
| UK vs EU spending per person | $4,758 vs $5,544 (−14%, 2018-24 average) |
| UK vs EU vacancy rate (2024) | 13.5% vs 7.2% |
| Burnout | peaked in 2022 (72.2); fell 8.7 pts by 2024 in other high-income countries vs 4.3 in the UK |
| Vacancy vs burnout | r = 0.58 across 1,484 region-years |
| Forecast accuracy (2024 backtest) | 17-27% lower error than a "no change" forecast |
| Forecast-led procurement (2024 backtest) | over-ordering cut from 11.1% to 2.2% of use (−80%); 6 of 212 regions short, by 0.01% of use |
| UK capacity scenario | −0.5 day stay + readmissions to 12.5% → ~3.7M bed-days/year freed (≈11,800 beds), ≈150k tCO₂e and ≈20k t waste avoided if not refilled |

## The application

| Page | What it does |
|---|---|
| Home | KPIs, phase-shaded trends for any set of countries, headline findings |
| Shock and recovery | ICU shock by country, backlog rise vs recovery, UK vs EU, ED and respiratory trends |
| Strain early warning | 0-100 strain score and K-means groups for every region, watch-list with the main driver, strain vs 2018-19 |
| Forecasts | 2025 forecasts with 80% intervals for any region or country, plus backtest accuracy |
| Capacity and supply planner | 2025 bed-days, CO₂ and waste; what-if sliders for length of stay and readmissions; procurement backtest |
| Efficiency frontier | DEA efficiency score and benchmark peers for each country |
| Workforce and spending | burnout, vacancies, UK vs EU and high-income peers, disease trends |
| Method | measures, formulas, assumptions and caveats |

## Run it

```bash
pip install -r requirements.txt
python train.py                 # builds every model and output (about 20 s)
streamlit run app/Home.py
```

**Docker:** `docker build -t healthcap . && docker run -p 8501:8501 healthcap`

**Streamlit Community Cloud:** push this repo to GitHub, then go to share.streamlit.io → New app → main file `app/Home.py`. On first run the app trains the models itself if `outputs/` is missing.

## Built to scale

- **Schema-driven.** Any data that matches `DATA_DICTIONARY.md` (for example real trust or ICB returns) can go in `data/`, or be pointed to with `HEALTHCAP_DATA=/path`. No code changes are needed.
- **Global models.** One forecasting model per indicator and horizon learns across every region. More regions means more training data, not more models.
- **Train once, serve fast.** `train.py` writes every result to `outputs/`, and the app only reads and caches. Retraining can run on a schedule (cron or GitHub Actions) when new quarters arrive.
- **Modular package.** `healthcap/` keeps data, strain, forecast, efficiency and supply logic separate from the UI, so the same functions can sit behind an API or a Power BI dataflow.
- **Assumptions in one place.** Supply, waste and carbon factors live in `healthcap/config.py` and can be edited live in the app.

## Repository

```
data/                 5 CSV tables (star schema) + DATA_DICTIONARY.md
healthcap/            data.py, strain.py, forecast.py, efficiency.py, supply.py, config.py
train.py              end-to-end pipeline → outputs/
outputs/              model outputs used by the app
app/                  Streamlit app (Home.py + pages/)
notebooks/            healthcap_analysis.ipynb: every headline number, reproducible
METHOD.md             method notes: measures, formulas, assumptions, caveats
Dockerfile, requirements.txt
```

## Method in brief

Full detail is in [METHOD.md](METHOD.md).

- **Aggregation:** country = population-weighted mean of its regions; overall = simple mean of 32 countries.
- **Strain score:** mean z-score of ICU occupancy, ED 4-hour % (reversed), elective wait, vacancy and burnout, rescaled 0-100; K-means with k = 3.
- **Forecasts:** direct multi-horizon gradient boosting predicting the change over 1-4 quarters; trained to 2023 Q4 and tested on 2024 against a naive forecast.
- **Efficiency:** input-oriented DEA with variable returns to scale. Inputs: spend, doctors, nurses, beds. Outputs: ED 4-hour %, 1/wait, 100 − readmission %.
- **Supplies:** there are no supply records, so supplies, waste and CO₂ are modelled from bed-days using published factors:
  - 37.9 kgCO₂e per inpatient bed-day ([BMJ Innovations, 2025](https://bmjgroup.com/newsroom/virtual-ward-bed-uses-4-times-less-carbon-than-traditional-inpatient-bed/))
  - 45 / 138 kgCO₂e and 5.5 kg waste per acute / ICU bed-day ([Prasad et al., 2021](https://doi.org/10.1007/s11367-021-01998-8))
- **A null result:** resourcing (spend, beds, staff) does not predict elective waits when whole countries are held out (mean R² < 0). Recovery in this scenario looks country-specific, so we make no causal driver claims.

## Limitations

- The data is synthetic.
- Correlations are not causes.
- Supply, waste and CO₂ figures are scenario estimates that depend on the stated factors.
- General bed occupancy (85%) and the ICU share of beds (4%) are assumptions.
- Crude disease rates are not age-standardised.
