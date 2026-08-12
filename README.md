# CloudLens — Cloud Cost Intelligence for SMBs

Prototype (M0 from the [PRD](docs/PRD.md)): upload an AWS billing / Cost & Usage Report CSV and get:

- **Cost change analysis** — month-over-month drivers ranked by dollar impact (new services, increases, decreases)
- **Plain-English narrative** — what happened and why, with every figure computed deterministically from your data
- **Prioritized savings action plan** — detector-based recommendations (NAT gateway, data transfer, EBS/gp3, EC2 rightsizing & Savings Plans, RDS, S3 tiering, CloudWatch) with estimated savings, risk/effort labels, and step-by-step fixes
- **Charts** — daily spend trend, spend by service, top drivers of change

All analysis runs entirely in the browser — billing data never leaves the user's machine (the zero-trust wedge from the GTM plan).

## Run

```bash
npm install
npm run dev
```

Then open the printed URL and click **"Try with sample data"** or upload your own CSV.

## Supported CSV formats

Flexible header matching supports simple exports (`Date, Service, Usage Type, Region, Resource ID, Usage Amount, Cost`) as well as AWS CUR column names (`lineItem/UsageStartDate`, `lineItem/ProductCode`, `lineItem/UnblendedCost`, ...).

## Stack

Vite + React + TypeScript, Recharts, PapaParse. Lint: `npm run lint`. Build: `npm run build`.
