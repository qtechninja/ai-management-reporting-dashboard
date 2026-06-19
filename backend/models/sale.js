function getAll(db, { since, until, region, product } = {}) {
  let sql = 'SELECT s.*, c.name as customerName, c.plan as customerPlan FROM sales s JOIN customers c ON s.customerId = c.id WHERE 1=1';
  const params = [];
  if (since) { sql += ' AND s.createdAt >= ?'; params.push(since); }
  if (until) { sql += ' AND s.createdAt <= ?'; params.push(until); }
  if (region) { sql += ' AND s.region = ?'; params.push(region); }
  if (product) { sql += ' AND s.product = ?'; params.push(product); }
  sql += ' ORDER BY s.createdAt DESC';
  return db.prepare(sql).all(...params);
}

function getById(db, id) {
  return db.prepare('SELECT * FROM sales WHERE id = ?').get(id);
}

function create(db, { amount, product, region, customerId, createdAt }) {
  const stmt = db.prepare(`
    INSERT INTO sales (amount, product, region, customerId, createdAt)
    VALUES (?, ?, ?, ?, ?)
  `);
  const result = stmt.run(amount, product, region, customerId, createdAt || new Date().toISOString());
  return getById(db, result.lastInsertRowid);
}

function update(db, id, fields) {
  const allowed = ['amount', 'product', 'region', 'customerId'];
  const entries = Object.entries(fields).filter(([k]) => allowed.includes(k));
  if (!entries.length) return getById(db, id);
  const sql = `UPDATE sales SET ${entries.map(([k]) => `${k} = ?`).join(', ')} WHERE id = ?`;
  db.prepare(sql).run(...entries.map(([, v]) => v), id);
  return getById(db, id);
}

function remove(db, id) {
  return db.prepare('DELETE FROM sales WHERE id = ?').run(id);
}

function getRevenueSummary(db, since) {
  return db.prepare(`
    SELECT
      COALESCE(SUM(amount), 0) as revenue,
      COUNT(*) as transactions
    FROM sales
    WHERE createdAt >= ?
  `).get(since);
}

function getTimeseries(db, since, groupBy = 'day') {
  const groupExpr = groupBy === 'week'
    ? "strftime('%Y-W%W', createdAt)"
    : groupBy === 'month'
    ? "strftime('%Y-%m', createdAt)"
    : "date(createdAt)";
  return db.prepare(`
    SELECT
      ${groupExpr} as period,
      SUM(amount) as revenue,
      COUNT(*) as transactions
    FROM sales
    WHERE createdAt >= ?
    GROUP BY ${groupExpr}
    ORDER BY period ASC
  `).all(since);
}

function getByRegion(db, since) {
  return db.prepare(`
    SELECT region, SUM(amount) as revenue, COUNT(*) as transactions
    FROM sales WHERE createdAt >= ?
    GROUP BY region ORDER BY revenue DESC
  `).all(since);
}

function getByProduct(db, since) {
  return db.prepare(`
    SELECT product, SUM(amount) as revenue, COUNT(*) as transactions
    FROM sales WHERE createdAt >= ?
    GROUP BY product ORDER BY revenue DESC
  `).all(since);
}

module.exports = { getAll, getById, create, update, remove, getRevenueSummary, getTimeseries, getByRegion, getByProduct };
