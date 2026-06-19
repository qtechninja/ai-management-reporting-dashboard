function seed(db) {
  const { count } = db.prepare('SELECT COUNT(*) as count FROM customers').get();
  if (count > 0) return;

  const now = new Date();
  const daysAgo = (n) => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    return d.toISOString();
  };

  const customerData = [
    { name: 'Acme Corp', plan: 'enterprise', status: 'active', acq: 320 },
    { name: 'TechFlow Inc', plan: 'pro', status: 'active', acq: 290 },
    { name: 'DataSync Solutions', plan: 'pro', status: 'active', acq: 265 },
    { name: 'CloudFirst Ltd', plan: 'enterprise', status: 'active', acq: 250 },
    { name: 'NexGen Systems', plan: 'starter', status: 'active', acq: 240 },
    { name: 'InfoPath Analytics', plan: 'pro', status: 'active', acq: 220 },
    { name: 'StreamLine Co', plan: 'starter', status: 'active', acq: 210 },
    { name: 'PivotData Group', plan: 'pro', status: 'active', acq: 200 },
    { name: 'Visionary Tech', plan: 'enterprise', status: 'active', acq: 185 },
    { name: 'Quantum Labs', plan: 'starter', status: 'active', acq: 175 },
    { name: 'SkyBridge Software', plan: 'pro', status: 'active', acq: 160 },
    { name: 'Atlas Ventures', plan: 'starter', status: 'active', acq: 150 },
    { name: 'Meridian AI', plan: 'enterprise', status: 'active', acq: 140 },
    { name: 'CoreLogic Corp', plan: 'pro', status: 'active', acq: 130 },
    { name: 'Apex Digital', plan: 'starter', status: 'active', acq: 120 },
    { name: 'Blue Horizon Tech', plan: 'pro', status: 'active', acq: 110 },
    { name: 'FusionWave Ltd', plan: 'starter', status: 'active', acq: 100 },
    { name: 'Cascade Systems', plan: 'pro', status: 'active', acq: 90 },
    { name: 'Zenith Analytics', plan: 'enterprise', status: 'active', acq: 80 },
    { name: 'PrimeEdge Solutions', plan: 'starter', status: 'active', acq: 75 },
    { name: 'Vector Intelligence', plan: 'pro', status: 'active', acq: 65 },
    { name: 'Luminary Data', plan: 'starter', status: 'active', acq: 55 },
    { name: 'Orbit Analytics', plan: 'pro', status: 'active', acq: 45 },
    { name: 'Insight Engine', plan: 'enterprise', status: 'active', acq: 38 },
    { name: 'NovaStream Inc', plan: 'starter', status: 'active', acq: 30 },
    { name: 'Pinnacle Data Co', plan: 'pro', status: 'active', acq: 22 },
    { name: 'Everest Analytics', plan: 'starter', status: 'active', acq: 15 },
    { name: 'Sunrise Tech Group', plan: 'pro', status: 'active', acq: 10 },
    { name: 'Catalyst Software', plan: 'starter', status: 'active', acq: 6 },
    { name: 'BrightPath Systems', plan: 'enterprise', status: 'active', acq: 3 },
    { name: 'IronClad Analytics', plan: 'starter', status: 'churned', acq: 180, churnDays: 60 },
    { name: 'Redwood Tech', plan: 'pro', status: 'churned', acq: 200, churnDays: 80 },
    { name: 'Glacier Software', plan: 'starter', status: 'churned', acq: 230, churnDays: 100 },
    { name: 'Sandstorm Data', plan: 'starter', status: 'churned', acq: 270, churnDays: 120 },
    { name: 'Cobalt Systems', plan: 'pro', status: 'churned', acq: 300, churnDays: 140 },
    { name: 'Ember Analytics', plan: 'starter', status: 'churned', acq: 310, churnDays: 160 },
    { name: 'Flashpoint Tech', plan: 'starter', status: 'churned', acq: 280, churnDays: 90 },
    { name: 'Horizon Bridge', plan: 'enterprise', status: 'churned', acq: 350, churnDays: 180 },
    { name: 'GreenField AI', plan: 'starter', status: 'active', acq: 28 },
    { name: 'Silverline Corp', plan: 'pro', status: 'active', acq: 18 },
  ];

  const insertCustomer = db.prepare(`
    INSERT INTO customers (name, plan, status, acquisitionDate, churnedAt) VALUES (?, ?, ?, ?, ?)
  `);

  const customerIds = [];
  for (const c of customerData) {
    const result = insertCustomer.run(
      c.name,
      c.plan,
      c.status,
      daysAgo(c.acq),
      c.churnDays ? daysAgo(c.churnDays) : null
    );
    if (c.status === 'active') customerIds.push(result.lastInsertRowid);
  }

  const products = [
    { name: 'Insights Basic', minAmt: 49, maxAmt: 99 },
    { name: 'Analytics Pro', minAmt: 199, maxAmt: 499 },
    { name: 'Dashboard Suite', minAmt: 599, maxAmt: 999 },
    { name: 'Reports Plus', minAmt: 299, maxAmt: 699 },
    { name: 'Data Hub', minAmt: 999, maxAmt: 2499 },
  ];

  const regions = ['North America', 'Europe', 'Asia Pacific', 'Latin America', 'Middle East'];

  const insertSale = db.prepare(`
    INSERT INTO sales (amount, product, region, customerId, createdAt) VALUES (?, ?, ?, ?, ?)
  `);

  // Generate ~160 sales spread over 180 days with upward trend
  const saleConfig = [
    // days ago range, count, weight multiplier for recent
    { minDay: 155, maxDay: 180, count: 12 },
    { minDay: 130, maxDay: 155, count: 14 },
    { minDay: 105, maxDay: 130, count: 16 },
    { minDay: 80, maxDay: 105, count: 20 },
    { minDay: 55, maxDay: 80, count: 24 },
    { minDay: 30, maxDay: 55, count: 28 },
    { minDay: 5, maxDay: 30, count: 32 },
    { minDay: 0, maxDay: 5, count: 14 },
  ];

  let saleCounter = 0;
  for (const batch of saleConfig) {
    for (let i = 0; i < batch.count; i++) {
      const dayOffset = batch.minDay + ((saleCounter * 7 + i * 3) % (batch.maxDay - batch.minDay + 1));
      const product = products[(saleCounter + i) % products.length];
      const region = regions[(saleCounter * 3 + i * 7) % regions.length];
      const customerId = customerIds[(saleCounter + i * 2) % customerIds.length];
      const amountRange = product.maxAmt - product.minAmt;
      const amount = +(product.minAmt + (((saleCounter + i) * 137) % amountRange)).toFixed(2);

      // Vary the time within the day
      const saleDate = new Date(now);
      saleDate.setDate(saleDate.getDate() - dayOffset);
      saleDate.setHours((saleCounter * 3 + i * 5) % 24);
      saleDate.setMinutes((saleCounter * 7 + i * 11) % 60);

      insertSale.run(amount, product.name, region, customerId, saleDate.toISOString());
      saleCounter++;
    }
  }

  // Seed a couple of sample AI queries to show query history
  const insertQuery = db.prepare(`
    INSERT INTO ai_queries (question, generatedSql, answer, createdAt) VALUES (?, ?, ?, ?)
  `);

  insertQuery.run(
    'What is the total revenue by region this month?',
    "SELECT region, SUM(amount) as revenue FROM sales WHERE createdAt >= date('now', '-30 days') GROUP BY region ORDER BY revenue DESC",
    'North America leads with the highest revenue this month, followed by Europe. Asia Pacific and Latin America show strong growth momentum, while Middle East has the smallest contribution. Overall the geographic distribution is fairly balanced with North America accounting for approximately 35% of total monthly revenue.',
    daysAgo(5)
  );

  insertQuery.run(
    'Which product has the highest average deal size?',
    "SELECT product, AVG(amount) as avg_deal, COUNT(*) as deals FROM sales GROUP BY product ORDER BY avg_deal DESC",
    'Data Hub has by far the highest average deal size at over $1,700 per transaction. Dashboard Suite follows at around $800, while Reports Plus averages approximately $500. Analytics Pro and Insights Basic represent the entry-level tiers with lower average deal sizes but higher transaction volumes.',
    daysAgo(12)
  );

  console.log('Database seeded with sample data.');
}

module.exports = seed;
