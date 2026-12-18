import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency } from '@/lib/utils';
import type { MonthlyPoint } from '@/types';

export function RevenueChart({ data, title = 'Sales overview' }: { data: MonthlyPoint[]; title?: string }) {
  const total = data.reduce((s, d) => s + d.revenue, 0);
  return (
    <div className="card p-5 sm:p-6">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold">{title}</h3>
          <p className="text-sm text-forest-900/55">Revenue by month</p>
        </div>
        <p className="font-display text-2xl font-semibold text-forest-700">{formatCurrency(total)}</p>
      </div>
      <div className="h-64">
        {data.length === 0 ? (
          <div className="grid h-full place-items-center text-sm text-forest-900/50">No sales yet — they'll show up here.</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ left: -12, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#84cc16" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#84cc16" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 6" stroke="rgba(15,61,46,.08)" vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} stroke="rgba(15,61,46,.5)" />
              <YAxis tickLine={false} axisLine={false} fontSize={12} stroke="rgba(15,61,46,.5)" tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
              <Tooltip formatter={(v) => [formatCurrency(Number(v)), 'Revenue']} contentStyle={{ borderRadius: 16, border: 'none', boxShadow: '0 10px 30px -10px rgba(6,28,21,.25)' }} />
              <Area type="monotone" dataKey="revenue" stroke="#17523a" strokeWidth={2.5} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
