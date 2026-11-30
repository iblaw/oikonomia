# Oikonomia

Oikonomia is a healthcare resource-planning prototype. It helps health-system
leaders explore how capacity, workforce, essential supplies, procurement, and
recovery measures relate to serving more patients safely, keeping critical
supplies available, and reducing avoidable waste.

The current product is a prototype, not a live allocation or procurement
system. Its bundled performance, workforce, spending, and fictional regional
data are synthetic. Historical examples cover 2018 Q1 to 2024 Q4; illustrative
forecasts end in 2025 Q4 and are not current forecasts. Supply, capacity,
environmental, and procurement results include modeled scenarios and stated
assumptions. They are not observed real-world impact.

## Current experience

The deployed React frontend is available at
[oikonomia-lovat.vercel.app](https://oikonomia-lovat.vercel.app/).

| Area | What it currently provides |
|---|---|
| Overview | Forecast outlook, health-system findings, pandemic-phase comparisons, and WHO-region priority action plans |
| Resource portfolio | Region-scoped Manpower, Materials, Money, Demand, and Impact measures, a quarterly hospital and modelled consumable outlook, and a browser-local materials need / surplus board |
| Detailed analysis | Country drill-downs for modeled supply needs, procurement, capacity, waste, and environmental scenarios |
| Data & Integrations | API health check, API documentation link, and dataset upload to the API |
| Method | Definitions, formulas, assumptions, validation notes, and limitations |

The frontend reads bundled demo snapshots. Uploading a dataset registers and
validates it through the API, but does **not** make it the dataset shown on the
Overview. The public frontend does not currently have a deployed API configured,
so API health checks and uploads require a reachable API address.

The repository also contains a legacy Streamlit analysis app and a FastAPI
backend. The longer-term direction is to connect Manpower, Materials, Money,
demand, and impact tracking, with controlled resource transfers considered for
a later phase. Those capabilities are not all implemented in the current app.

## Data and evidence boundaries

- The bundled five-table dataset contains 32 countries and 212 fictional
  health-system regions. Country names and some reference classifications are
  based on public sources; performance, workforce, and spending values are
  simulated.
- Forecast and scenario outputs should be treated as planning examples, not
  guarantees or automatic allocation instructions.
- The quarterly resource outlook uses historic synthetic data through 2024 and
  existing projections through 2025 Q4. It is not a current forecast. Quarterly
  consumable quantities are derived from bed-days and assumed use, not actual
  orders, stock, or observed consumption.
- The dataset has no item-level stock, actual procurement, patient activity,
  facility budgets, or patient insurance records. Derived supply needs and
  waste estimates cannot replace those operational records.
- Materials need and surplus entries are stored only in the current browser.
  They are not shared across facilities and do not trigger matching or stock movement.
- Correlations are not causal evidence. Review safety, equity, data quality,
  and local context before acting on any finding.

See [DATA_DICTIONARY.md](DATA_DICTIONARY.md),
[METHOD.md](METHOD.md), and
[FORECASTS_FIRST_REVIEW.md](FORECASTS_FIRST_REVIEW.md) for field definitions,
methods, model evaluation, and caveats.

## Run locally

### React frontend

```powershell
cd frontend
npm ci
npm run dev
```

The frontend is built with React, TypeScript, and Vite. Validate it with:

```powershell
npm run lint
npm run build
```

To deploy the frontend to Vercel, use `frontend/` as the project root. For API
features, set `VITE_API_BASE_URL` to a deployed, reachable API URL in the
frontend build environment.

### Python analysis app and API

From the repository root, using Python 3.12 or later:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python train.py
```

Regenerate the frontend's scoped portfolio snapshot from the CSV source data with:

```powershell
python scripts\export_resource_portfolio.py
```

The exported values remain synthetic and are grouped using the same population-weighted
regional-to-country and equal-country aggregation described in the Method page.

Run the legacy Streamlit app:

```powershell
streamlit run app/Home.py
```

Run the API in a separate terminal:

```powershell
uvicorn api.main:app --reload
```

The API health endpoint is at `http://localhost:8000/health`; interactive API
documentation is at `http://localhost:8000/docs`. To require an API key, set
`HEALTHCAP_API_KEY`; clients then send it in the `X-API-Key` header.

Run the Python API tests with:

```powershell
pytest -q
```

### Docker

Build and run the legacy Streamlit app:

```powershell
docker build -t oikonomia-app .
docker run -p 8501:8501 oikonomia-app
```

Build and run the API:

```powershell
docker build -f Dockerfile.api -t oikonomia-api .
docker run -p 8000:8000 oikonomia-api
```

## Repository map

```text
frontend/       React and Vite product frontend
api/            FastAPI endpoints for analysis and dataset registration
healthcap/      Shared data validation, analysis, forecasting, and scenario code
app/            Legacy Streamlit analysis interface
data/           Bundled synthetic CSV data and data dictionary
outputs/        Generated analysis and model outputs
notebooks/      Exploratory and reproducible analysis
tests/          Python API tests
train.py        Runs the Python analysis pipeline
METHOD.md       Measures, formulas, assumptions, and caveats
```

## Current analytical capabilities

The Python analysis pipeline includes regional strain summaries, four-quarter
forecasts for selected capacity indicators, country efficiency comparisons,
procurement backtests, and capacity/environment scenarios. Forecasts are
evaluated against a persistence baseline on the supplied synthetic data.
Procurement, supply, carbon, and waste estimates depend on modeled activity and
assumptions; they do not represent actual inventory or realized savings.

The React frontend and Python backend share the same analytical intent, but
uploaded API datasets are not yet wired to replace the React frontend's bundled
dashboard data. Review the method and data notes before interpreting any
outputs.
