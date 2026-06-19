const express = require('express');
const router = express.Router();

const DB_SCHEMA = `
Tables in the SQLite database:

customers(id, name, plan TEXT ['starter','pro','enterprise'], status TEXT ['active','churned'], acquisitionDate TEXT, churnedAt TEXT)
sales(id, amount REAL, product TEXT ['Insights Basic','Analytics Pro','Dashboard Suite','Reports Plus','Data Hub'], region TEXT ['North America','Europe','Asia Pacific','Latin America','Middle East'], customerId INTEGER FK->customers.id, createdAt TEXT)
ai_queries(id, question TEXT, generatedSql TEXT, answer TEXT, createdAt TEXT)

All dates are ISO 8601 strings. Use date() and strftime() for date manipulation.
`;

function getAnthropicClient() {
  const Anthropic = require('@anthropic-ai/sdk');
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

// POST /api/ai/summary
router.post('/summary', async (req, res) => {
  try {
    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({ error: 'ANTHROPIC_API_KEY not configured. Add it to backend/.env to enable AI features.' });
    }

    const db = req.app.locals.db;
    const days = parseInt(req.body.days || 30, 10);
    const since = new Date();
    since.setDate(since.getDate() - days);
    const sinceStr = since.toISOString();

    const metrics = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as revenue, COUNT(*) as transactions
      FROM sales WHERE createdAt >= ?
    `).get(sinceStr);

    const customers = db.prepare(`
      SELECT COUNT(*) as total,
             COUNT(CASE WHEN status='active' THEN 1 END) as active,
             COUNT(CASE WHEN status='churned' THEN 1 END) as churned
      FROM customers
    `).get();

    const byRegion = db.prepare(`
      SELECT region, ROUND(SUM(amount),2) as revenue, COUNT(*) as transactions
      FROM sales WHERE createdAt >= ? GROUP BY region ORDER BY revenue DESC
    `).all(sinceStr);

    const byProduct = db.prepare(`
      SELECT product, ROUND(SUM(amount),2) as revenue, COUNT(*) as transactions
      FROM sales WHERE createdAt >= ? GROUP BY product ORDER BY revenue DESC
    `).all(sinceStr);

    const topCustomers = db.prepare(`
      SELECT c.name, c.plan, ROUND(SUM(s.amount),2) as spend
      FROM customers c JOIN sales s ON s.customerId = c.id
      WHERE s.createdAt >= ? GROUP BY c.id ORDER BY spend DESC LIMIT 5
    `).all(sinceStr);

    const planBreakdown = db.prepare(`
      SELECT plan, COUNT(*) as count FROM customers WHERE status='active' GROUP BY plan
    `).all();

    const churnRate = customers.total > 0 ? ((customers.churned / customers.total) * 100).toFixed(1) : 0;
    const convRate = customers.active > 0
      ? ((planBreakdown.filter(p => p.plan !== 'starter').reduce((a, b) => a + b.count, 0) / customers.active) * 100).toFixed(1)
      : 0;

    const context = `
Business metrics for the last ${days} days:

REVENUE: $${metrics.revenue.toFixed(2)} across ${metrics.transactions} transactions

CUSTOMERS: ${customers.active} active, ${customers.churned} churned (churn rate: ${churnRate}%)
Plan breakdown: ${planBreakdown.map(p => `${p.count} ${p.plan}`).join(', ')}
Conversion rate (paid plans): ${convRate}%

REVENUE BY REGION:
${byRegion.map(r => `  ${r.region}: $${r.revenue} (${r.transactions} sales)`).join('\n')}

REVENUE BY PRODUCT:
${byProduct.map(p => `  ${p.product}: $${p.revenue} (${p.transactions} sales)`).join('\n')}

TOP CUSTOMERS:
${topCustomers.map(c => `  ${c.name} (${c.plan}): $${c.spend}`).join('\n')}
`;

    const anthropic = getAnthropicClient();
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: `You are an executive business analyst. Based on the following business metrics, write a concise executive summary (3-4 paragraphs) that highlights key performance indicators, notable trends, risks, and strategic recommendations. Be specific with the numbers and write in a professional, actionable tone.\n\n${context}`,
      }],
    });

    const summary = message.content[0].text;
    res.json({ data: { summary, generatedAt: new Date().toISOString(), period: { days, since: sinceStr } } });
  } catch (err) {
    console.error('AI summary error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate AI summary' });
  }
});

// POST /api/ai/query
router.post('/query', async (req, res) => {
  try {
    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({ error: 'ANTHROPIC_API_KEY not configured. Add it to backend/.env to enable AI features.' });
    }

    const { question } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'Question is required' });
    }

    const db = req.app.locals.db;
    const anthropic = getAnthropicClient();

    // Step 1: Generate SQL
    const sqlResponse = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      messages: [{
        role: 'user',
        content: `You are a SQLite expert. Given this database schema:\n${DB_SCHEMA}\n\nWrite a single SQLite SELECT query to answer: "${question}"\n\nRules:\n- Only write a SELECT statement, nothing else\n- No markdown, no explanation, just the raw SQL\n- Use proper SQLite syntax\n- Limit results to 50 rows max\n- If the question can't be answered with this schema, write: SELECT 'Unable to answer this question with available data' as message`,
      }],
    });

    let generatedSql = sqlResponse.content[0].text.trim();
    // Strip any accidental markdown fences
    generatedSql = generatedSql.replace(/^```sql?\n?/i, '').replace(/\n?```$/, '').trim();

    // Safety: only allow SELECT
    if (!generatedSql.toUpperCase().startsWith('SELECT')) {
      generatedSql = "SELECT 'Only SELECT queries are allowed' as message";
    }

    // Step 2: Execute SQL
    let rows = [];
    let sqlError = null;
    try {
      rows = db.prepare(generatedSql).all();
    } catch (e) {
      sqlError = e.message;
      rows = [];
    }

    // Step 3: Generate natural language answer
    const resultsText = sqlError
      ? `SQL execution error: ${sqlError}`
      : rows.length === 0
      ? 'The query returned no results.'
      : JSON.stringify(rows.slice(0, 20), null, 2);

    const answerResponse = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      messages: [{
        role: 'user',
        content: `A user asked: "${question}"\n\nThe SQL query returned these results:\n${resultsText}\n\nWrite a clear, concise answer in 2-3 sentences explaining what the data shows. Be specific with numbers. If there was an error, explain it helpfully.`,
      }],
    });

    const answer = answerResponse.content[0].text;

    // Step 4: Save to history
    const aiQueryModel = require('../models/aiQuery');
    const saved = aiQueryModel.create(db, { question: question.trim(), generatedSql, answer });

    res.json({
      data: {
        id: saved.id,
        question: question.trim(),
        generatedSql,
        answer,
        results: rows,
        createdAt: saved.createdAt,
      },
    });
  } catch (err) {
    console.error('AI query error:', err);
    res.status(500).json({ error: err.message || 'Failed to process query' });
  }
});

// GET /api/ai/queries — history
router.get('/queries', (req, res) => {
  try {
    const db = req.app.locals.db;
    const aiQueryModel = require('../models/aiQuery');
    const queries = aiQueryModel.getAll(db, 20);
    res.json({ data: queries });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch query history' });
  }
});

module.exports = router;
