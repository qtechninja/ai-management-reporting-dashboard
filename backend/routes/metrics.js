const express = require('express');
const router = express.Router();

function parseRange(range) {
  const match = String(range || '30d').match(/^(\d+)([dwmy])$/);
  if (!match) return 30;
  const [, n, unit] = match;
  const num = parseInt(n, 10);
  if (unit === 'd') return num;
  if (unit === 'w') return num * 7;
  if (unit === 'm') return num * 30;
  if (unit === 'y') return num * 365;
  return 30;
}

function getSince(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function getPrevSince(days) {
  const d = new Date();
  d.setDate(d.getDate() - days * 2);
  return d.toISOString();
}

// GET /api/metrics?range=30d
router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;
    const days = parseRange(req.query.range);
    const since = getSince(days);
    const prevSince = getPrevSince(days);
    const prevUntil = getSince(days);

    const { revenue, transactions } = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as revenue, COUNT(*) as transactions
      FROM sales WHERE createdAt >= ?
    `).get(since);

    const { prevRevenue } = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as prevRevenue
      FROM sales WHERE createdAt >= ? AND createdAt < ?
    `).get(prevSince, prevUntil);

    const { activeUsers } = db.prepare(`
      SELECT COUNT(*) as activeUsers FROM customers WHERE status = 'active'
    `).get();

    const { prevActiveUsers } = db.prepare(`
      SELECT COUNT(*) as prevActiveUsers FROM customers WHERE status = 'active' AND acquisitionDate < ?
    `).get(prevUntil);

    const { totalCustomers, churnedCustomers } = db.prepare(`
      SELECT COUNT(*) as totalCustomers,
             COUNT(CASE WHEN status = 'churned' THEN 1 END) as churnedCustomers
      FROM customers
    `).get();

    const churnRate = totalCustomers > 0 ? (churnedCustomers / totalCustomers) * 100 : 0;

    const { paidCustomers } = db.prepare(`
      SELECT COUNT(*) as paidCustomers FROM customers
      WHERE status = 'active' AND plan != 'starter'
    `).get();

    const conversionRate = activeUsers > 0 ? (paidCustomers / activeUsers) * 100 : 0;

    const revenueChange = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : 0;
    const usersChange = prevActiveUsers > 0 ? ((activeUsers - prevActiveUsers) / prevActiveUsers) * 100 : 0;

    const byRegion = db.prepare(`
      SELECT region, SUM(amount) as revenue, COUNT(*) as transactions
      FROM sales WHERE createdAt >= ?
      GROUP BY region ORDER BY revenue DESC
    `).all(since);

    const byProduct = db.prepare(`
      SELECT product, SUM(amount) as revenue, COUNT(*) as transactions
      FROM sales WHERE createdAt >= ?
      GROUP BY product ORDER BY revenue DESC
    `).all(since);

    res.json({
      data: {
        revenue: +revenue.toFixed(2),
        revenueChange: +revenueChange.toFixed(1),
        transactions,
        activeUsers,
        usersChange: +usersChange.toFixed(1),
        churnRate: +churnRate.toFixed(1),
        totalCustomers,
        churnedCustomers,
        conversionRate: +conversionRate.toFixed(1),
        paidCustomers,
        byRegion,
        byProduct,
        period: { days, since },
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});

// GET /api/metrics/timeseries?range=30d
router.get('/timeseries', (req, res) => {
  try {
    const db = req.app.locals.db;
    const days = parseRange(req.query.range);
    const since = getSince(days);

    const groupBy = days <= 14 ? 'day' : days <= 90 ? 'week' : 'month';

    const groupExpr = groupBy === 'week'
      ? "strftime('%Y-W%W', createdAt)"
      : groupBy === 'month'
      ? "strftime('%Y-%m', createdAt)"
      : "date(createdAt)";

    const timeseries = db.prepare(`
      SELECT
        ${groupExpr} as period,
        ROUND(SUM(amount), 2) as revenue,
        COUNT(*) as transactions
      FROM sales
      WHERE createdAt >= ?
      GROUP BY ${groupExpr}
      ORDER BY period ASC
    `).all(since);

    const newCustomers = db.prepare(`
      SELECT
        ${groupExpr.replace('createdAt', 'acquisitionDate')} as period,
        COUNT(*) as newCustomers
      FROM customers
      WHERE acquisitionDate >= ?
      GROUP BY ${groupExpr.replace('createdAt', 'acquisitionDate')}
      ORDER BY period ASC
    `).all(since);

    const customerMap = Object.fromEntries(newCustomers.map(r => [r.period, r.newCustomers]));
    const merged = timeseries.map(row => ({
      ...row,
      newCustomers: customerMap[row.period] || 0,
    }));

    res.json({ data: { timeseries: merged, groupBy } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch timeseries' });
  }
});

module.exports = router;
