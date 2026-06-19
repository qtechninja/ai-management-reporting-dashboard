# MVP Plan: AI Management Reporting Dashboard

## Description
A Claude-powered management dashboard that turns raw business data into natural-language executive summaries and interactive KPI visualizations.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS + Recharts
- **backend**: Node.js + Express + Anthropic SDK
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. KPI tiles — revenue, churn, active users, and conversion rate pulled live from SQLite
2. Claude AI executive summary — one-click narrative insight generation over the current dataset
3. Natural language query — type a business question, Claude writes the SQL and returns results in plain English
4. Interactive charts — line and bar charts (Recharts) for trend and breakdown views
5. Date-range filter — slice all metrics and AI summaries by week, month, or quarter

## Pages
- Dashboard
- AI Insights
- Query Builder

## API Endpoints
- GET /api/metrics?range=30d
- GET /api/metrics/timeseries?range=30d
- POST /api/ai/summary
- POST /api/ai/query
- GET /api/reports

## Data Models
### Sale
Fields: id, amount, product, region, customerId, createdAt

### Customer
Fields: id, name, plan, status, acquisitionDate, churnedAt

### AiQuery
Fields: id, question, generatedSql, answer, createdAt
