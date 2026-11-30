# Oikonomia frontend

Oikonomia is a React and Vite prototype for health-system planning. The dashboard
uses bundled demo data; uploading a dataset registers it with the API but does
not replace the dashboard data.

The Overview includes a region-scoped resource portfolio. To regenerate its
bundled CSV-derived data snapshot, run `python scripts\export_resource_portfolio.py`
from the repository root.

## Local development

From this directory, install dependencies with `npm install`, then run
`npm run dev`. The Data & Integrations page defaults to `http://localhost:8000`
for local API development.

## Vercel deployment

Deploy this directory as the Vercel project root. The included `vercel.json`
rewrite supports direct navigation and refreshes on the client-side routes.

If an Oikonomia API has been deployed, configure `VITE_API_BASE_URL` as a
production environment variable in Vercel and redeploy. Without that API, the
frontend still runs, but API health checks and dataset uploads are unavailable.
