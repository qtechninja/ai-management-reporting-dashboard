function getAll(db, { status, plan } = {}) {
  let sql = 'SELECT * FROM customers WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (plan) { sql += ' AND plan = ?'; params.push(plan); }
  sql += ' ORDER BY acquisitionDate DESC';
  return db.prepare(sql).all(...params);
}

function getById(db, id) {
  return db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
}

function create(db, { name, plan, status, acquisitionDate, churnedAt }) {
  const stmt = db.prepare(`
    INSERT INTO customers (name, plan, status, acquisitionDate, churnedAt)
    VALUES (?, ?, ?, ?, ?)
  `);
  const result = stmt.run(name, plan || 'starter', status || 'active', acquisitionDate, churnedAt || null);
  return getById(db, result.lastInsertRowid);
}

function update(db, id, fields) {
  const allowed = ['name', 'plan', 'status', 'acquisitionDate', 'churnedAt'];
  const entries = Object.entries(fields).filter(([k]) => allowed.includes(k));
  if (!entries.length) return getById(db, id);
  const sql = `UPDATE customers SET ${entries.map(([k]) => `${k} = ?`).join(', ')} WHERE id = ?`;
  db.prepare(sql).run(...entries.map(([, v]) => v), id);
  return getById(db, id);
}

function remove(db, id) {
  return db.prepare('DELETE FROM customers WHERE id = ?').run(id);
}

module.exports = { getAll, getById, create, update, remove };
