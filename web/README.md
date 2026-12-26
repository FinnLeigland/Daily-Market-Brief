# Daily Market Brief: web version

The Next.js front end for the dashboard. It renders the same research as the Streamlit app, from JSON files that a
scheduled GitHub Actions job ([`web-data.yml`](../.github/workflows/web-data.yml)) builds with the Python models and
publishes to this repo's `data` branch every 15 minutes during market hours. Every page is prerendered and refreshed in
the background every 5 minutes, so nothing waits on a data provider.

| Page | Route |
| --- | --- |
| Landing page | `/` |
| Dashboard (daily brief) | `/app` |
| Macro & Regime | `/app/macro` |
| Sector Rotation | `/app/rotation` |
| Equity Screen | `/app/screen` |
| Methodology | `/app/methodology` |

Micro, Stock Lab and the Analyst Desk are still on the Streamlit version and are coming here next.

## Run it locally

```bash
npm install
npm run dev            # reads the published data from GitHub
npm run dev:local      # reads ./dev-data instead (write it with: uv run python scripts/export_web.py web/dev-data)
```

## Deploy

Import the repository in Vercel and set the **Root Directory** to `web`. No environment variables are needed
(`DATA_URL` overrides where the data is read from).

- `vercel.json` skips a deploy when nothing under `web/` changed since the last one (so the daily picks commits don't
  trigger rebuilds) and never deploys the `data` branch.
- If GitHub can't be reached during a background refresh, the last good version of each page keeps being served and
  the refresh is retried on the next visit.

Stack: Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, TypeScript. Charts are hand-written SVG.
