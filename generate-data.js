// generate-data.js — creates a realistic sales dataset (1M rows) to power the dashboard.
//
// Run:  node generate-data.js [rows]   (defaults to 1,000,000)
//
// Each row: { region, month, product, units, revenue }
//   region  — one of 4 regions
//   month   — 2026-01 .. 2026-12
//   product — one of 5 products
//   units   — 1..50
//   revenue — units × price (price varies by product)

const fs = require('fs');
const path = require('path');

const ROWS = Number(process.argv[2] || 1_000_000);
const REGIONS = ['North', 'South', 'East', 'West'];
const PRODUCTS = [
  { name: 'Widget', price: 19.99 },
  { name: 'Gadget', price: 49.99 },
  { name: 'Gizmo', price: 9.99 },
  { name: 'Doohickey', price: 29.99 },
  { name: 'Contraption', price: 99.99 },
];
const MONTHS = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`);

// Deterministic PRNG so the dataset is reproducible.
let seed = 42;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

const rows = [];
for (let i = 0; i < ROWS; i++) {
  const region = REGIONS[Math.floor(rand() * REGIONS.length)];
  const month = MONTHS[Math.floor(rand() * MONTHS.length)];
  const product = PRODUCTS[Math.floor(rand() * PRODUCTS.length)];
  const units = 1 + Math.floor(rand() * 50);
  rows.push({
    region,
    month,
    product: product.name,
    units,
    revenue: Math.round(units * product.price * 100) / 100,
  });
}

const out = path.join(__dirname, 'sales.json');
fs.writeFileSync(out, JSON.stringify(rows));
console.log(`Wrote ${ROWS.toLocaleString()} rows (${(fs.statSync(out).size / 1024 / 1024).toFixed(1)} MB) to ${out}`);
