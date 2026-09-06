// server.js — serves the dashboard and a pre-aggregated summary API.
//
// Run:  node generate-data.js   (once, to create sales.json)
//        node server.js          →  http://localhost:3000
//
// The key performance idea: the 1M-row dataset is aggregated ONCE at startup
// into small summary tables (by region, by month, by product). Every API
// request then reads from those summaries in O(1) instead of scanning 1M rows.

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'sales.json');

// ---- load + aggregate once at startup --------------------------------------

function loadAndAggregate() {
  const rows = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

  const byRegion = {};
  const byMonth = {};
  const byProduct = {};

  // Single O(n) pass over the data builds all three summaries at once.
  for (const r of rows) {
    (byRegion[r.region] ||= { revenue: 0, units: 0 }).revenue += r.revenue;
    byRegion[r.region].units += r.units;

    (byMonth[r.month] ||= { revenue: 0, units: 0 }).revenue += r.revenue;
    byMonth[r.month].units += r.units;

    (byProduct[r.product] ||= { revenue: 0, units: 0 }).revenue += r.revenue;
    byProduct[r.product].units += r.units;
  }

  return {
    totalRows: rows.length,
    totalRevenue: rows.reduce((s, r) => s + r.revenue, 0),
    totalUnits: rows.reduce((s, r) => s + r.units, 0),
    byRegion: Object.entries(byRegion).map(([k, v]) => ({ name: k, ...v })),
    byMonth: Object.entries(byMonth).map(([k, v]) => ({ name: k, ...v })),
    byProduct: Object.entries(byProduct).map(([k, v]) => ({ name: k, ...v })),
  };
}

// ---- HTTP server -----------------------------------------------------------

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/api/summary') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(summary));
  }

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(fs.readFileSync(path.join(__dirname, 'public', 'index.html')));
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

if (!fs.existsSync(DATA_FILE)) {
  console.error('sales.json not found. Run:  node generate-data.js');
  process.exit(1);
}

const summary = loadAndAggregate();
server.listen(PORT, () => {
  console.log(`Dashboard running at http://localhost:${PORT}`);
  console.log(`Loaded ${summary.totalRows.toLocaleString()} rows, aggregated in one pass.`);
});
