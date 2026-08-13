# Product Requirements Document (PRD)
# CloudLens — Cloud Cost Intelligence for Small & Mid-Sized Businesses

**Version:** 1.0 (Draft)
**Author:** Product / Founding Team
**Date:** August 2026
**Status:** For review

---

## 1. Executive Summary

CloudLens is a self-serve SaaS that ingests cloud billing data (AWS first; GCP and Azure next) and answers the one question every small company asks: **"Why did my cloud bill go up, and what exactly do I do about it?"**

Unlike enterprise FinOps platforms (CloudHealth, Cloudability, Apptio) that cost $2K–$20K+/month and require dedicated FinOps staff, CloudLens is built for companies spending **$500–$50K/month** on cloud, with no FinOps team, no time, and no budget for consultants. It delivers plain-English root-cause analysis of cost spikes and a prioritized, step-by-step savings action plan — in under 15 minutes from signup.

**North-star metric:** Verified monthly savings delivered to customers.

---

## 2. Problem Statement

Small and mid-sized companies experience:

1. **Opaque bills.** AWS Cost & Usage Reports (CUR) contain millions of line items with cryptic SKU names. Founders/engineers can't map "USW2-DataTransfer-Out-Bytes" to a business decision.
2. **Silent cost creep.** Bills grow 10–30% quarter over quarter from forgotten resources, unoptimized instances, data transfer, orphaned volumes/snapshots, and over-provisioning — with no alerting until the invoice arrives.
3. **No affordable help.** Enterprise cost tools price on % of spend or high flat fees (often $24K+/yr minimums). Consultants charge $10K+ engagements. Native tools (AWS Cost Explorer, Trusted Advisor) show *what* changed but rarely *why*, and give generic recommendations without prioritization or implementation steps.
4. **No one owns the bill.** In a 5–50 person company, cost optimization is nobody's job. Anything that requires ongoing manual analysis simply doesn't happen.

**Core job-to-be-done:** *"When my cloud bill goes up, help me understand why in plain language and tell me the 3–5 highest-impact things to do about it, so I can cut cost without breaking production."*

---

## 3. Market Gap & Opportunity

### 3.1 Landscape
| Segment | Players | Why they fail SMBs |
|---|---|---|
| Enterprise FinOps suites | Apptio Cloudability, VMware CloudHealth, Flexera | $20K–$200K+/yr, sales-led, need FinOps staff |
| Cloud-native tools | AWS Cost Explorer, Trusted Advisor, Azure Cost Mgmt | Reactive, generic, no root-cause narrative, single-cloud |
| Automation-first tools | Spot.io, ProsperOps, Zesty | Focus on RI/SP automation only; % of savings fees; scary for non-experts |
| DIY / spreadsheets | CUR + Athena + Excel | Requires data engineering time SMBs don't have |

### 3.2 The Gap
**No product combines (a) automated root-cause analysis of cost changes, (b) plain-English explanations, (c) prioritized actionable fixes with implementation steps, at (d) SMB self-serve pricing (<$200/mo).**

### 3.3 Market Size
- ~30M+ SMBs globally; millions on AWS/GCP/Azure. Cloud spend among SMBs growing ~20% YoY.
- Beachhead: startups & SMBs spending $1K–$50K/mo on AWS (~hundreds of thousands of accounts). At $49–$299/mo, a 1% beachhead capture ≈ $50M–$150M ARR potential; expansion into multi-cloud and MSP/agency channel extends TAM well past $1B.

### 3.4 Target Customers (ICP)
1. **Seed–Series B startups** (5–50 engineers, $2K–$50K/mo AWS). Buyer: CTO/founding engineer.
2. **SMBs / digital agencies** running SaaS or client workloads ($500–$10K/mo). Buyer: technical lead or owner.
3. **(Later) MSPs & dev shops** managing multiple client accounts — multi-tenant channel play.

**Personas:**
- *Priya, CTO at a 20-person startup:* bill jumped 40% last month; investors ask about burn; she has 30 minutes, not 30 hours.
- *Marcus, agency tech lead:* manages 12 client AWS accounts; needs per-client reports he can forward.

---

## 4. Product Vision & Positioning

**Vision:** Every small company has a virtual FinOps analyst that watches their cloud spend 24/7, explains every change, and hands them a savings playbook.

**Positioning statement:** *For small companies without FinOps teams, CloudLens is the cloud cost analyst that explains why your bill went up and exactly how to lower it — for the price of a single EC2 instance, not a consultant.*

**Differentiators:**
1. Root-cause narratives, not dashboards ("Your bill rose $1,240 because NAT Gateway data processing tripled after the Aug 3 deploy of service X").
2. Prioritized action plans with effort/risk/savings estimates and copy-paste implementation steps (console clicks, CLI, or Terraform).
3. Self-serve onboarding in <15 minutes via read-only IAM role or one-time billing file upload.
4. Flat, transparent pricing — never % of spend.

---

## 5. Scope

### 5.1 MVP (v1 — AWS only)

**F1. Onboarding & Data Ingestion**
- Connect via read-only cross-account IAM role (CloudFormation one-click template) accessing Cost Explorer API and/or CUR in S3.
- Alternative: manual upload of CUR/invoice CSV (zero-permission trial path).
- Security: read-only, billing-scoped permissions; no access to workload data; SOC 2 roadmap; encryption at rest/in transit.
- Time-to-first-insight: <15 min (API) / <5 min (upload).

**F2. Cost Change Analysis Engine (core)**
- Ingest 6–13 months of history; normalize to service → usage type → resource/tag hierarchy.
- Detect and rank cost changes MoM/WoW: new services, usage growth, pricing changes, credit expirations, RI/SP coverage drops.
- Anomaly detection (statistical baseline per service/usage type) with spike attribution.
- Output: ranked "Top drivers of change" with $ impact and confidence.

**F3. Plain-English Insights & Narratives**
- LLM-generated (with deterministic guardrails: every $ figure traced to underlying data) monthly/weekly narrative: what changed, why, what it means.
- Drill-down from narrative → charts → raw line items for verification.

**F4. Savings Recommendations & Action Plan**
- Detectors (MVP set): idle/underutilized EC2 & RDS; unattached EBS volumes & old snapshots; idle load balancers & elastic IPs; over-provisioned instances (rightsizing via CloudWatch metrics when permitted); NAT gateway / data-transfer hotspots; gp2→gp3 migration; S3 storage-class opportunities; RI/Savings Plan coverage gaps; forgotten dev/test resources (off-hours scheduling).
- Each recommendation: estimated monthly savings, risk level, effort level, and step-by-step fix (console + CLI + Terraform snippet).
- Prioritized plan: "Do these 5 things to save ~$X/mo."
- Track status: open / dismissed / done; verify realized savings after implementation.

**F5. Alerts & Reports**
- Weekly email digest + real-time anomaly alerts (email, Slack).
- Monthly executive summary (PDF/shareable link) — bill vs. last month, drivers, savings achieved.
- Budget thresholds and forecast ("on track to spend $X this month").

**F6. Accounts, Billing, Admin**
- Org/workspace with multi-user (owner, admin, viewer); multiple AWS accounts per org.
- Stripe self-serve subscription; 14-day free trial (or free forever tier with monthly-only analysis).

### 5.2 v1.1–v2 (Post-MVP)
- GCP and Azure connectors (same analysis engine, normalized schema — design schema cloud-agnostically from day 1).
- Tag hygiene & cost allocation (per-team/per-product/per-customer views).
- "Ask your bill" chat interface (natural-language Q&A over cost data).
- MSP mode: multi-tenant client workspaces, white-label reports.
- Kubernetes cost visibility (later).

### 5.3 Explicit Non-Goals (MVP)
- No automated remediation/write access to customer clouds (recommend only — builds trust; automation later as opt-in).
- No % of savings pricing. No enterprise features (SSO/SAML, custom contracts) in v1.
- No container/K8s-level allocation in v1.

---

## 6. User Journeys (MVP)

1. **First insight:** Sign up → connect AWS (IAM role or CSV) → within 15 min see dashboard: current spend, MoM change, top 5 change drivers, top 5 savings actions with $ estimates.
2. **Spike investigation:** Slack alert "EC2-Other up 60% ($430) since Tuesday" → click through → narrative attributes it to NAT data processing in us-east-1 → recommendation: VPC endpoint for S3, est. $380/mo saved, low risk, steps included → mark done → CloudLens verifies drop next week.
3. **Monthly report:** Auto-generated exec summary emailed to founder; forwardable to investors/board.

---

## 7. Success Metrics

| Category | Metric | Target (6 mo post-launch) |
|---|---|---|
| Activation | Signup → connected account → first insight viewed | ≥60% |
| Value | Median identified savings as % of monthly bill | ≥15% |
| Value | Verified realized savings per active customer | ≥$300/mo avg |
| Engagement | WAU/MAU of connected orgs | ≥50% |
| Revenue | Trial → paid conversion | ≥25% |
| Retention | Logo churn (monthly) | <3% |
| NPS | — | ≥50 |

---

## 8. Pricing (initial hypothesis, validate in beta)

- **Free:** 1 AWS account, monthly analysis only, top 3 recommendations.
- **Starter — $49/mo:** up to $5K/mo cloud spend, weekly analysis, alerts, full recommendations.
- **Growth — $149/mo:** up to $25K/mo spend, multi-account, Slack alerts, exec reports, rightsizing.
- **Scale — $299/mo:** up to $75K/mo spend, multi-cloud (when available), priority support.
- Flat tiers by spend band; never % of spend or % of savings.

---

## 9. Technical Requirements (high level)

- **Ingestion:** AWS Cost Explorer API + CUR (Parquet/CSV in S3) parsers; idempotent daily sync; cloud-agnostic normalized cost schema (FOCUS spec alignment recommended).
- **Analysis:** columnar store (e.g., ClickHouse/DuckDB/BigQuery) for aggregation; rules + statistical anomaly detection; LLM layer for narrative generation strictly grounded in computed facts (no hallucinated numbers — template + fill).
- **Security/compliance:** read-only least-privilege IAM policy (published & auditable); data encrypted (KMS) at rest, TLS in transit; per-tenant isolation; data deletion on request; SOC 2 Type I within 12 months.
- **Performance:** first analysis ≤15 min for accounts ≤$100K/mo spend; dashboard queries <2s p95.
- **Reliability:** daily sync SLA; alerting latency <6h from anomaly onset (Cost Explorer data delay is the floor — set expectations in UI).

---

## 10. Go-to-Market (summary)

- **Wedge:** free "Upload your AWS invoice, get a savings report in 5 minutes" tool — zero-permission, viral, SEO/content magnet ("why is my AWS bill so high").
- **Channels:** content/SEO on specific cost problems (NAT gateway costs, EBS snapshots, data transfer), founder communities (Indie Hackers, HN, r/aws), AWS Marketplace listing, accountant/bookkeeper & MSP referrals.
- **Trust builders:** published IAM policy, security page, "we never get write access," public savings case studies.

---

## 11. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| AWS improves native tooling | Differentiate on cross-cloud, narratives, and actionability; move fast to multi-cloud |
| Trust barrier to granting IAM access | CSV-upload trial path; read-only policy published; SOC 2 roadmap |
| LLM produces wrong numbers | Deterministic computation of all figures; LLM only phrases pre-computed facts |
| Savings recs break production | Risk labels, "safe first" ordering, no auto-remediation in v1 |
| Low willingness to pay at small spend | Free tier for <$1K/mo; monetize $2K+ spenders |
| Cost Explorer data latency (~24h) | Set expectations; CUR-based near-real-time later |

---

## 12. Milestones (aggressive, small team)

| Milestone | Scope | Target |
|---|---|---|
| M0 — Prototype | CSV/CUR upload → change analysis + top recommendations report | Week 4 |
| M1 — Private beta | IAM connector, dashboard, weekly digest, 10 design partners | Week 10 |
| M2 — Public launch | Alerts, action-plan tracking, Stripe billing, free tier | Week 16 |
| M3 — Expansion | GCP connector, MSP mode beta, verified-savings loop | Week 26 |

---

## 13. Open Questions

1. Free tier vs. free trial — which drives better activation for this ICP? (A/B in beta.)
2. Minimum viable rightsizing: is CloudWatch read permission acceptable to ICP, or billing-only for v1?
3. FOCUS-spec schema from day 1 vs. AWS-native first? (Recommend FOCUS-aligned.)
4. Should verified-savings be the headline marketing metric ("Customers saved $X")?
5. Brand/name check: "CloudLens" placeholder — trademark search needed.
