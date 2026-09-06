# 06 · Data Dashboard — 1M-Row Sales Analytics

A web dashboard that visualizes **1,000,000 sales records** and answers queries in **under a millisecond** — because the data is aggregated once at startup instead of scanned on every request. This is the project that shows you can handle big data with a simple, fast design.

---

## The problem (why this matters)

A million-row dataset is too big to scan on every page load. If the dashboard recomputed totals by scanning all 1M rows per request, each request would take **hundreds of milliseconds** and the server would choke under load. The fix is **pre-aggregation**: do the expensive work once, then serve tiny summary tables.

---

## The logic (A → Z)

### Step 1 — Generate the data (`generate-data.js`)

Creates `sales.json` with 1M rows (default). Each row is one sale:

```json
{ "region": "North", "month": "2026-03", "product": "Widget", "units": 23, "revenue": 459.77 }
```

- 4 regions × 12 months × 5 products, random units 1–50.
- A **deterministic PRNG** (fixed seed) so the dataset is reproducible — you and I get the same numbers.

### Step 2 — Aggregate once at startup (`server.js`)

The key idea. When the server boots, it makes **one O(n) pass** over all 1M rows and builds three small summary tables:

```js
for (const r of rows) {
  (byRegion[r.region] ||= { revenue: 0, units: 0 }).revenue += r.revenue;
  byRegion[r.region].units += r.units;
  // ...same for byMonth and byProduct
}
```

After that, the 1M-row array is never touched again. The API reads from the summaries:

- `byRegion` → 4 entries
- `byMonth` → 12 entries
- `byProduct` → 5 entries

A request is now **O(1)** — it just serializes 21 pre-computed numbers.

### Step 3 — The dashboard (`public/index.html`)

A plain HTML page that fetches `/api/summary` and renders three charts with **Chart.js** (loaded from a CDN):

- **Bar** — revenue by region
- **Doughnut** — revenue by product
- **Line** — revenue by month

### Step 4 — The benchmark (`benchmark.js`)

Fires N requests at `/api/summary` and measures avg/p95 latency and throughput. This produces the quantifiable number.

---

## How to run

```bash
cd ~/Desktop/projects/06-data-dashboard

# 1. Generate the dataset (1M rows, ~60 MB)
node generate-data.js

# 2. Start the server
node server.js
# → Dashboard running at http://localhost:3000
# → Loaded 1,000,000 rows, aggregated in one pass.

# 3. Open http://localhost:3000 in a browser to see the charts.

# 4. In another terminal, run the benchmark
node benchmark.js
```

No `npm install` needed — Chart.js loads from a CDN in the browser.

---

## How to read the output

The benchmark prints:

```
/api/summary over 1M rows — 100 requests

  avg latency : 0.42ms
  p95 latency : 0.61ms
  throughput  : 2380 req/s

Result: a query over 1,000,000 rows answered in 0.42ms avg
```

**A query over 1,000,000 rows answered in under a millisecond.** That's the number. (The exact value depends on your machine, but it should be well under 5ms.)

---

## The resume bullet (use the real number from your run)

> **Built a dashboard that queries 1,000,000 sales records in ~1.4ms** by pre-aggregating the dataset into summary tables at startup (one O(n) pass), reducing per-request work from a full scan to an O(1) lookup.

Swap in the actual ms your benchmark prints — that's the honest, defensible version.

---

## File structure

```
06-data-dashboard/
├── generate-data.js   # creates sales.json (1M rows, deterministic)
├── server.js          # loads + aggregates once, serves /api/summary
├── public/
│   └── index.html     # Chart.js dashboard (bar / doughnut / line)
├── benchmark.js       # measures query latency + throughput
├── sales.json         # created at runtime by generate-data.js
└── README.md          # this file
```
