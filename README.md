# Oikonomia

**Plan health-system capacity and essential resources with a clear view of
pressure, workforce, supplies, and recovery.**

Oikonomia is an interactive health-system planning and analysis application.
It brings regional performance indicators, quarterly outlooks, resource
estimates, and scenario controls together so health leaders can explore
pressures and discuss possible responses.

The application is live and usable as a planning demonstration. Its bundled
health-system figures are simulated, and its estimates are not connected to
real facility operations. That boundary is important: Oikonomia supports
exploration and discussion; it does not allocate resources, place orders, or
prove that a scenario will improve care.

The dashboard's historical examples cover 2018 Q1 to 2024 Q4. Its forecast
examples end in 2025 Q4, so they are not current forecasts. Supply, capacity,
carbon, waste, and procurement figures are calculated estimates based on the
assumptions described on the Method page.

## Explore Oikonomia

The deployed React frontend is available at
[oikonomia-lovat.vercel.app](https://oikonomia-lovat.vercel.app/).

| Area | What you can explore |
|---|---|
| Overview | Regional health-system findings, comparisons across pandemic phases, forecasts, and priority actions |
| Resource portfolio | A regional view of manpower, materials, money, health needs, and recovery, including a quarterly hospital-pressure and estimated-supply outlook |
| Materials board | Buttons to record a supply need or surplus in a pop-up form; entries remain in the current browser |
| Detailed analysis | Country-level views of supply estimates, procurement backtests, capacity, waste, and environmental scenarios |
| Data & Integrations | API connection status, API documentation, and dataset upload when a reachable API is configured |
| Method | Plain-language explanations of the data, calculations, assumptions, and limitations |

## Project team

| Team member | Role | Contribution |
|---|---|---|
| Lawal Ibrahim Olawale | Team Lead; UI/UX Design | Leads the team and the product's user experience and interface design. |
| Ferdinand Ekpo | AI and Data Specialist | Leads the data and AI work, including analytical methods and forecast exploration. |
| Joseph James | Member | |

## Data and how to interpret it

Oikonomia's dashboard uses bundled data snapshots to provide a consistent
experience. A companion FastAPI service validates and registers uploaded
datasets; the dashboard continues to use its bundled snapshots. API checks and
uploads work when a reachable API address is configured. The repository also
includes a Streamlit analysis interface for the Python analysis workflow.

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
- The materials need and surplus board saves entries only in the browser where
  they were entered. Entries are not shared, checked against inventory, matched,
  approved, reserved, or transferred between facilities.
- The dataset has no item-level stock, actual procurement, patient activity,
  facility budgets, or patient insurance records. Derived supply needs and
  waste estimates cannot replace those operational records.
- Correlations are not causal evidence. Review safety, equity, data quality,
  and local context before acting on any finding.

See the in-app Method page for a plain-language explanation of the dashboard's
calculations and assumptions. [DATA_DICTIONARY.md](DATA_DICTIONARY.md),
[METHOD.md](METHOD.md), and [FORECASTS_FIRST_REVIEW.md](FORECASTS_FIRST_REVIEW.md)
provide detailed field definitions, methods, model evaluation, and caveats.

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

Run the Streamlit analysis interface:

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

Build and run the Streamlit analysis interface:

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

## Analysis included in the repository

The analysis tools include regional pressure summaries, four-quarter forecasts
for selected capacity measures, country resource comparisons, procurement
backtests, and capacity and environmental scenarios. Forecasts are evaluated
against a simple no-change baseline using the supplied simulated data. Supply,
carbon, and waste figures are estimates based on modeled activity and stated
assumptions; they are not actual inventory or measured savings.

The React dashboard and Python analysis tools serve related planning workflows.
Dataset uploads are validated by the API and are separate from the bundled data
shown in the dashboard. Review the Method page and data notes when interpreting
results.
