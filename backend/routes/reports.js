const express = require('express');
const router = express.Router();

// GET /api/reports
router.get('/', (req, res) => {
  try {
    const db = req.app.locals.db;

    const totalRevenue = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM sales').get().total;
    const totalSales = db.prepare('SELECT COUNT(*) as count FROM sales').get().count;
    const avgDeal = totalSales > 0 ? totalRevenue / totalSales : 0;

    const byProduct = db.prepare(`
      SELECT product, SUM(amount) as revenue, COUNT(*) as transactions,
             ROUND(AVG(amount), 2) as avgDeal
      FROM sales GROUP BY product ORDER BY revenue DESC
    `).all();

    const byRegion = db.prepare(`
      SELECT region, SUM(amount) as revenue, COUNT(*) as transactions,
             ROUND(AVG(amount), 2) as avgDeal
      FROM sales GROUP BY region ORDER BY revenue DESC
    `).all();

    const byPlan = db.prepare(`
      SELECT plan, COUNT(*) as customers,
             COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
             COUNT(CASE WHEN status = 'churned' THEN 1 END) as churned
      FROM customers GROUP BY plan ORDER BY customers DESC
    `).all();

    const topCustomers = db.prepare(`
      SELECT c.id, c.name, c.plan, c.status,
             COALESCE(SUM(s.amount), 0) as totalSpend,
             COUNT(s.id) as purchases
      FROM customers c
      LEFT JOIN sales s ON s.customerId = c.id
      GROUP BY c.id
      ORDER BY totalSpend DESC
      LIMIT 10
    `).all();

    const monthlyRevenue = db.prepare(`
      SELECT strftime('%Y-%m', createdAt) as month,
             ROUND(SUM(amount), 2) as revenue,
             COUNT(*) as transactions
      FROM sales
      GROUP BY month
      ORDER BY month DESC
      LIMIT 12
    `).all().reverse();

    res.json({
      data: {
        summary: {
          totalRevenue: +totalRevenue.toFixed(2),
          totalSales,
          avgDeal: +avgDeal.toFixed(2),
        },
        byProduct,
        byRegion,
        byPlan,
        topCustomers,
        monthlyRevenue,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

module.exports = router;
