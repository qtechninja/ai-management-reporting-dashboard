import { useState, useEffect, useCallback } from 'react';
import { Brain, Sparkles, Clock, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';
import { Spinner } from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';

const RANGES = [
  { label: 'Last 7 days', value: 7 },
  { label: 'Last 30 days', value: 30 },
  { label: 'Last 90 days', value: 90 },
  { label: 'Last year', value: 365 },
];

function SummaryDisplay({ summary, generatedAt }) {
  const paragraphs = summary.split('\n\n').filter(Boolean);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <Clock className="w-3.5 h-3.5" />
        Generated {new Date(generatedAt).toLocaleString()}
      </div>
      <div className="prose prose-sm max-w-none">
        {paragraphs.map((p, i) => (
          <p key={i} className="text-sm text-gray-700 leading-relaxed">{p}</p>
        ))}
      </div>
    </div>
  );
}

function QueryHistoryItem({ query }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-gray-900">{query.question}</p>
          <span className="text-xs text-gray-400 flex-shrink-0 mt-0.5">
            {new Date(query.createdAt).toLocaleDateString()}
          </span>
        </div>
      </button>
      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-3">
          {query.answer && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Answer</p>
              <p className="text-sm text-gray-700">{query.answer}</p>
            </div>
          )}
          {query.generatedSql && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Generated SQL</p>
              <pre className="text-xs bg-gray-50 border border-gray-200 rounded-lg p-3 overflow-x-auto text-gray-700 font-mono">
                {query.generatedSql}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AIInsightsPage() {
  const [days, setDays] = useState(30);
  const [generating, setGenerating] = useState(false);
  const [summary, setSummary] = useState(null);
  const [summaryError, setSummaryError] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(null);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const res = await api.get('/ai/queries');
      setHistory(res.data || []);
    } catch (e) {
      setHistoryError(e.message);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const generateSummary = async () => {
    setGenerating(true);
    setSummaryError(null);
    setSummary(null);
    try {
      const res = await api.post('/ai/summary', { days });
      setSummary(res.data);
    } catch (e) {
      setSummaryError(e.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">AI Insights</h1>
        <p className="text-sm text-gray-500 mt-0.5">Claude-generated executive summaries from your business data</p>
      </div>

      {/* Summary generator */}
      <div className="card card-body">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center">
            <Brain className="w-4 h-4 text-primary-600" />
          </div>
          <h2 className="text-base font-semibold text-gray-900">Executive Summary</h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="flex-1">
            <label className="text-xs font-medium text-gray-700 block mb-1.5">Analysis period</label>
            <select
              value={days}
              onChange={e => setDays(Number(e.target.value))}
              className="input-field"
            >
              {RANGES.map(r => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={generateSummary}
              disabled={generating}
              className="btn-primary gap-2"
            >
              {generating ? (
                <>
                  <Spinner className="w-4 h-4" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Summary
                </>
              )}
            </button>
          </div>
        </div>

        {summaryError && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{summaryError}</p>
          </div>
        )}

        {!generating && !summaryError && !summary && (
          <div className="text-center py-10 border-2 border-dashed border-gray-200 rounded-xl">
            <Brain className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-400">Select a time period and click Generate to get an AI-powered executive summary</p>
          </div>
        )}

        {generating && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Spinner className="w-7 h-7 mb-3" />
            <p className="text-sm text-gray-600 font-medium">Analysing your business data...</p>
            <p className="text-xs text-gray-400 mt-1">Claude is reviewing metrics, trends, and patterns</p>
          </div>
        )}

        {summary && !generating && (
          <div className="bg-gradient-to-br from-primary-50 to-blue-50 border border-primary-100 rounded-xl p-5">
            <SummaryDisplay summary={summary.summary} generatedAt={summary.generatedAt} />
          </div>
        )}
      </div>

      {/* Query history */}
      <div className="card card-body">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Query History</h2>
        {historyLoading && (
          <div className="flex justify-center py-8">
            <Spinner className="w-5 h-5" />
          </div>
        )}
        {historyError && <ErrorState message={historyError} onRetry={loadHistory} />}
        {!historyLoading && !historyError && history.length === 0 && (
          <EmptyState
            title="No queries yet"
            message="Use the Query Builder to ask business questions and the history will appear here."
          />
        )}
        {!historyLoading && !historyError && history.length > 0 && (
          <div className="space-y-2">
            {history.map(q => <QueryHistoryItem key={q.id} query={q} />)}
          </div>
        )}
      </div>
    </div>
  );
}
