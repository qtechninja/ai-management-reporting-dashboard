import { useState, useEffect, useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { FileBarChart, TrendingUp, Globe, Package } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import { PlanBadge } from '../components/ui/Badge';

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-medium text-gray-700 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: {p.dataKey === 'revenue' ? fmt(p.value) : p.value}
        </p>
      ))}
    </div>
  );
}

function SummaryTile({ label, value }) {
  return (
    <div className="text-center">
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/reports');
      setData(res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-sm text-gray-500 mt-0.5">Deep-dive analytics across all your business data</p>
      </div>

      {/* Summary banner */}
      <div className="card card-body">
        <div className="grid grid-cols-3 gap-6 divide-x divide-gray-100">
          <SummaryTile label="Total Revenue" value={fmt(data.summary.totalRevenue)} />
          <SummaryTile label="Total Sales" value={data.summary.totalSales.toLocaleString()} />
          <SummaryTile label="Avg Deal Size" value={fmt(data.summary.avgDeal)} />
        </div>
      </div>

      {/* Monthly revenue trend */}
      <div className="card card-body">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-primary-600" />
          <h2 className="text-base font-semibold text-gray-900">Monthly Revenue</h2>
        </div>
        {data.monthlyRevenue?.length ? (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data.monthlyRevenue} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#4f46e5" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        ) : null}
      </div>

      {/* Region + Product */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card card-body">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="w-4 h-4 text-emerald-600" />
            <h2 className="text-base font-semibold text-gray-900">By Region</h2>
          </div>
          {data.byRegion?.length ? (
            <div className="space-y-3">
              {data.byRegion.map(r => (
                <div key={r.region}>
                  <div className="flex justify-between items-center text-sm mb-1">
                    <span className="font-medium text-gray-700">{r.region}</span>
                    <span className="text-gray-900 font-semibold">{fmt(r.revenue)}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div
                      className="bg-emerald-500 h-1.5 rounded-full"
                      style={{ width: `${(r.revenue / data.byRegion[0].revenue) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{r.transactions} sales · avg {fmt(r.avgDeal)}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="card card-body">
          <div className="flex items-center gap-2 mb-4">
            <Package className="w-4 h-4 text-amber-500" />
            <h2 className="text-base font-semibold text-gray-900">By Product</h2>
          </div>
          {data.byProduct?.length ? (
            <div className="space-y-3">
              {data.byProduct.map(p => (
                <div key={p.product}>
                  <div className="flex justify-between items-center text-sm mb-1">
                    <span className="font-medium text-gray-700">{p.product}</span>
                    <span className="text-gray-900 font-semibold">{fmt(p.revenue)}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div
                      className="bg-amber-500 h-1.5 rounded-full"
                      style={{ width: `${(p.revenue / data.byProduct[0].revenue) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{p.transactions} sales · avg {fmt(p.avgDeal)}</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Top customers */}
      <div className="card">
        <div className="card-body border-b border-gray-100 flex items-center gap-2">
          <FileBarChart className="w-4 h-4 text-primary-600" />
          <h2 className="text-base font-semibold text-gray-900">Top Customers by Revenue</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Plan</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Purchases</th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Total Spend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.topCustomers?.map((c, i) => (
                <tr key={c.id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-6 py-3 text-sm font-medium text-gray-900">{c.name}</td>
                  <td className="px-6 py-3"><PlanBadge plan={c.plan} /></td>
                  <td className="px-6 py-3 text-sm text-gray-600 text-right">{c.purchases}</td>
                  <td className="px-6 py-3 text-sm font-semibold text-gray-900 text-right">{fmt(c.totalSpend)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Plan breakdown */}
      <div className="card card-body">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Customer Plan Distribution</h2>
        {data.byPlan?.length ? (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={data.byPlan} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="plan" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="active" name="Active" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="churned" name="Churned" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : null}
      </div>
    </div>
  );
}
