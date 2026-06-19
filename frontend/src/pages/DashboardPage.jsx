import { useState, useEffect, useCallback } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { TrendingUp, TrendingDown, Users, DollarSign, UserMinus, Percent } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage, SkeletonCard } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';

const RANGES = [
  { label: '7 days', value: '7d' },
  { label: '30 days', value: '30d' },
  { label: '90 days', value: '90d' },
  { label: '1 year', value: '365d' },
];

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function fmtNum(n) {
  return new Intl.NumberFormat('en-US').format(n);
}

function Change({ value }) {
  if (value === undefined || value === null) return null;
  const positive = value >= 0;
  const Icon = positive ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${positive ? 'text-emerald-600' : 'text-red-500'}`}>
      <Icon className="w-3 h-3" />
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

function KpiCard({ title, value, change, icon: Icon, color, subtitle }) {
  return (
    <div className="card card-body">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1 truncate">{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
      {change !== undefined && (
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-1.5">
          <Change value={change} />
          <span className="text-xs text-gray-400">vs previous period</span>
        </div>
      )}
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-medium text-gray-700 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: {p.dataKey === 'revenue' ? fmt(p.value) : fmtNum(p.value)}
        </p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const [range, setRange] = useState('30d');
  const [metrics, setMetrics] = useState(null);
  const [timeseries, setTimeseries] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, t] = await Promise.all([
        api.get(`/metrics?range=${range}`),
        api.get(`/metrics/timeseries?range=${range}`),
      ]);
      setMetrics(m.data);
      setTimeseries(t.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Business performance at a glance</p>
        </div>
        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1">
          {RANGES.map(r => (
            <button
              key={r.value}
              onClick={() => setRange(r.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 ${
                range === r.value
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}

      {!error && (
        <>
          {/* KPI tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            ) : metrics ? (
              <>
                <KpiCard
                  title="Revenue"
                  value={fmt(metrics.revenue)}
                  change={metrics.revenueChange}
                  icon={DollarSign}
                  color="bg-primary-600"
                  subtitle={`${fmtNum(metrics.transactions)} transactions`}
                />
                <KpiCard
                  title="Active Users"
                  value={fmtNum(metrics.activeUsers)}
                  change={metrics.usersChange}
                  icon={Users}
                  color="bg-emerald-500"
                  subtitle={`${metrics.totalCustomers} total customers`}
                />
                <KpiCard
                  title="Churn Rate"
                  value={`${metrics.churnRate}%`}
                  icon={UserMinus}
                  color="bg-red-500"
                  subtitle={`${metrics.churnedCustomers} churned customers`}
                />
                <KpiCard
                  title="Conversion Rate"
                  value={`${metrics.conversionRate}%`}
                  icon={Percent}
                  color="bg-amber-500"
                  subtitle={`${metrics.paidCustomers} on paid plans`}
                />
              </>
            ) : null}
          </div>

          {/* Revenue trend chart */}
          <div className="card card-body">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Revenue Trend</h2>
            {loading ? (
              <div className="h-56 bg-gray-50 rounded-lg animate-pulse" />
            ) : timeseries?.timeseries?.length ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={timeseries.timeseries} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#4f46e5" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-gray-400 text-center py-12">No data for this period</p>
            )}
          </div>

          {/* Region + Product charts */}
          {!loading && metrics && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card card-body">
                <h2 className="text-base font-semibold text-gray-900 mb-4">Revenue by Region</h2>
                {metrics.byRegion?.length ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={metrics.byRegion} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                      <YAxis dataKey="region" type="category" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={100} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="revenue" name="Revenue" fill="#4f46e5" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="text-sm text-gray-400 text-center py-10">No data</p>}
              </div>

              <div className="card card-body">
                <h2 className="text-base font-semibold text-gray-900 mb-4">Revenue by Product</h2>
                {metrics.byProduct?.length ? (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={metrics.byProduct} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                      <YAxis dataKey="product" type="category" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={110} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="text-sm text-gray-400 text-center py-10">No data</p>}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
