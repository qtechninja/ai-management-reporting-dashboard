function getAll(db, limit = 20) {
  return db.prepare('SELECT * FROM ai_queries ORDER BY createdAt DESC LIMIT ?').all(limit);
}

function getById(db, id) {
  return db.prepare('SELECT * FROM ai_queries WHERE id = ?').get(id);
}

function create(db, { question, generatedSql, answer }) {
  const stmt = db.prepare(`
    INSERT INTO ai_queries (question, generatedSql, answer, createdAt)
    VALUES (?, ?, ?, datetime('now'))
  `);
  const result = stmt.run(question, generatedSql || null, answer || null);
  return getById(db, result.lastInsertRowid);
}

function update(db, id, fields) {
  const allowed = ['generatedSql', 'answer'];
  const entries = Object.entries(fields).filter(([k]) => allowed.includes(k));
  if (!entries.length) return getById(db, id);
  const sql = `UPDATE ai_queries SET ${entries.map(([k]) => `${k} = ?`).join(', ')} WHERE id = ?`;
  db.prepare(sql).run(...entries.map(([, v]) => v), id);
  return getById(db, id);
}

function remove(db, id) {
  return db.prepare('DELETE FROM ai_queries WHERE id = ?').run(id);
}

module.exports = { getAll, getById, create, update, remove };
