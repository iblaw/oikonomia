# Oikonomia frontend

Oikonomia is a React and Vite prototype for health-system planning. The dashboard
uses bundled demo data; uploading a dataset registers it with the API but does
not replace the dashboard data.

The Overview starts with a region-scoped resource portfolio and quarterly
hospital / modelled consumable outlook. The outlook uses synthetic data through
2024 and existing projections through 2025 Q4, so it is not a current forecast
or an estimate of actual facility stock. To regenerate the bundled CSV-derived
portfolio snapshot, run `python scripts\export_resource_portfolio.py` from the
repository root.

The Planning page includes browser-local fictional decision and supply-transfer
workflows. They do not authenticate approvers, connect to inventory systems, or
reserve or move real stock.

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
