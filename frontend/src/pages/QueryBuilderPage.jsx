import { useState } from 'react';
import { Search, Send, Code2, MessageSquare, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../lib/api';
import { Spinner } from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';

const EXAMPLE_QUESTIONS = [
  'What is the total revenue by region this month?',
  'Which product has the highest average deal size?',
  'How many customers churned in the last 90 days?',
  'What are the top 5 customers by total spend?',
  'Show me monthly revenue for the past 6 months',
  'What percentage of customers are on the enterprise plan?',
];

function ResultRow({ row, index }) {
  return (
    <tr className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
      {Object.values(row).map((val, i) => (
        <td key={i} className="px-4 py-2.5 text-sm text-gray-700 whitespace-nowrap">
          {val === null ? <span className="text-gray-400">null</span> : String(val)}
        </td>
      ))}
    </tr>
  );
}

function ResultsTable({ results }) {
  if (!results?.length) return null;
  const headers = Object.keys(results[0]);
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full text-left">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            {headers.map(h => (
              <th key={h} className="px-4 py-2.5 text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {results.map((row, i) => <ResultRow key={i} row={row} index={i} />)}
        </tbody>
      </table>
    </div>
  );
}

function QueryResult({ result }) {
  const [showSql, setShowSql] = useState(false);

  return (
    <div className="card card-body space-y-4">
      <div className="flex items-start gap-2">
        <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Search className="w-3 h-3 text-gray-500" />
        </div>
        <p className="text-sm font-medium text-gray-900">{result.question}</p>
      </div>

      <div className="flex items-start gap-2">
        <div className="w-6 h-6 rounded-full bg-primary-50 flex items-center justify-center flex-shrink-0 mt-0.5">
          <MessageSquare className="w-3 h-3 text-primary-600" />
        </div>
        <p className="text-sm text-gray-700 leading-relaxed">{result.answer}</p>
      </div>

      {result.results?.length > 0 && (
        <div>
          <p className="text-xs font-medium text-gray-500 mb-2">Raw Results ({result.results.length} rows)</p>
          <ResultsTable results={result.results} />
        </div>
      )}

      {result.generatedSql && (
        <div>
          <button
            onClick={() => setShowSql(v => !v)}
            className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 transition-colors"
          >
            <Code2 className="w-3.5 h-3.5" />
            {showSql ? 'Hide' : 'Show'} generated SQL
            {showSql ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          {showSql && (
            <pre className="mt-2 text-xs bg-gray-950 text-green-400 rounded-lg p-4 overflow-x-auto font-mono">
              {result.generatedSql}
            </pre>
          )}
        </div>
      )}

      <div className="text-xs text-gray-400 pt-1 border-t border-gray-100">
        {new Date(result.createdAt).toLocaleString()}
      </div>
    </div>
  );
}

export default function QueryBuilderPage() {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [results, setResults] = useState([]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const q = question.trim();
    if (!q || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/ai/query', { question: q });
      setResults(prev => [res.data, ...prev]);
      setQuestion('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExample = (q) => {
    setQuestion(q);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Query Builder</h1>
        <p className="text-sm text-gray-500 mt-0.5">Ask business questions in plain English — Claude writes the SQL and explains the results</p>
      </div>

      {/* Input */}
      <div className="card card-body">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="text-sm font-medium text-gray-700 block">Ask a question</label>
          <div className="flex gap-2">
            <textarea
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
              placeholder="e.g. What is the total revenue by region this month?"
              rows={2}
              className="input-field resize-none flex-1"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!question.trim() || loading}
              className="btn-primary self-end gap-2 flex-shrink-0"
            >
              {loading ? <Spinner className="w-4 h-4" /> : <Send className="w-4 h-4" />}
              {loading ? 'Asking...' : 'Ask'}
            </button>
          </div>
          <p className="text-xs text-gray-400">Press Enter to submit · Shift+Enter for new line</p>
        </form>

        <div className="mt-4 pt-4 border-t border-gray-100">
          <p className="text-xs font-medium text-gray-500 mb-2">Example questions</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_QUESTIONS.map(q => (
              <button
                key={q}
                onClick={() => handleExample(q)}
                disabled={loading}
                className="text-xs px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-lg border border-gray-200 transition-colors duration-150 text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Results */}
      {results.length === 0 && !loading && (
        <EmptyState
          icon={Search}
          title="No queries yet"
          message="Type a business question above and Claude will analyze your data and respond in plain English."
        />
      )}

      {loading && (
        <div className="card card-body flex flex-col items-center justify-center py-12 text-center">
          <Spinner className="w-7 h-7 mb-3" />
          <p className="text-sm text-gray-600 font-medium">Claude is analysing your data...</p>
          <p className="text-xs text-gray-400 mt-1">Writing SQL and interpreting results</p>
        </div>
      )}

      <div className="space-y-4">
        {results.map((r, i) => <QueryResult key={r.id || i} result={r} />)}
      </div>
    </div>
  );
}
