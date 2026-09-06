// benchmark.js — measures how fast the summary API answers over 1M rows.
//
// Run:  node generate-data.js   (once)
//        node server.js          (in another terminal)
//        node benchmark.js
//
// The headline number: a query over 1,000,000 rows answered in <1ms,
// because the data was aggregated once at startup.

const REQUESTS = Number(process.argv[2] || 100);
const PORT = process.env.PORT || 3000;

async function main() {
  // Warm-up request (skip cold-start skew)
  await fetch(`http://localhost:${PORT}/api/summary`);

  const latencies = [];
  const wallStart = Date.now();
  for (let i = 0; i < REQUESTS; i++) {
    const t0 = performance.now();
    await fetch(`http://localhost:${PORT}/api/summary`);
    latencies.push(performance.now() - t0);
  }
  const wallMs = Date.now() - wallStart;

  const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length;
  const sorted = [...latencies].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)];

  console.log(`\n/api/summary over 1M rows — ${REQUESTS} requests\n`);
  console.log(`  avg latency : ${avg.toFixed(2)}ms`);
  console.log(`  p95 latency : ${p95.toFixed(2)}ms`);
  console.log(`  throughput  : ${Math.round((REQUESTS / wallMs) * 1000)} req/s`);
  console.log(`\nResult: a query over 1,000,000 rows answered in ${avg.toFixed(2)}ms avg`);
}

main().catch((e) => {
  console.error('Is the server running? Start it with:  node server.js');
  console.error(e.message);
  process.exit(1);
});
