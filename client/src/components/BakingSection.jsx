import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { AlertTriangle, Calendar, Clock } from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function BakingSection({ state }) {
  const { metrics, bakingPlans, charts } = state;

  return (
    <div className="space-y-6">
      {/* Baking KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Thursday Cake Demand
          </div>
          <div
            className={`mt-2 text-2xl font-bold ${
              metrics.thursdayOverflowKg > 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {metrics.thursdayCakeDemandKg} kg
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Kavya (2 kg) + Imran (2 kg) + Neha (1 kg)
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Daily Baking Capacity
          </div>
          <div className="mt-2 text-2xl font-bold text-blue-600">
            {metrics.thursdayCapacityKg} kg / day
          </div>
          <div className="mt-1 text-xs text-slate-500">
            0.5 kg cake increments · 24h advance notice
          </div>
        </div>

        <div
          className={`rounded-xl border p-5 shadow-sm ${
            metrics.thursdayOverflowKg > 0 ? 'bg-red-50/60 border-red-200' : 'bg-white border-slate-200'
          }`}
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Capacity Overflow
          </div>
          <div
            className={`mt-2 text-2xl font-bold ${
              metrics.thursdayOverflowKg > 0 ? 'text-red-600' : 'text-emerald-600'
            }`}
          >
            {metrics.thursdayOverflowKg > 0 ? `+${metrics.thursdayOverflowKg} kg` : '0 kg'}
          </div>
          <div className="mt-1 text-xs font-medium text-red-700">
            {metrics.thursdayOverflowKg > 0
              ? 'Neha (1 kg) flagged for reschedule'
              : 'All days within capacity'}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Time Confirmations Needed
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600">
            {metrics.timeConfirmationsNeeded}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Orders missing exact delivery/pickup slot
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-1">
          Cake Load vs. 4 kg/day Capacity Limit
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Visualizes the 1 kg Thursday overflow above the 4 kg daily limit
        </p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.dailyCapacity} margin={{ top: 12, right: 20, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis
                domain={[0, (max) => Math.max(5, Math.ceil(max + 1))]}
                unit=" kg"
                tick={{ fontSize: 12, fill: '#475569' }}
              />
              <Tooltip
                formatter={(value, name) => [
                  `${value} kg`,
                  name === 'withinCapacityKg' ? 'Within 4 kg Capacity' : 'Overflow Above 4 kg',
                ]}
              />
              <ReferenceLine
                y={4}
                stroke="#DC2626"
                strokeWidth={2}
                strokeDasharray="4 4"
                label={{ value: '4 kg Max Capacity', position: 'insideTopRight', fill: '#DC2626', fontSize: 11 }}
              />
              <Bar dataKey="withinCapacityKg" stackId="cap" fill="#2563EB" name="Within Capacity" />
              <Bar dataKey="overflowKg" stackId="cap" fill="#DC2626" name="Overflow" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Day-by-Day Cards */}
      <div className="space-y-4">
        {bakingPlans.map((plan) => {
          const capWidth = Math.min((plan.withinCapacityKg / plan.maxCapacityKg) * 100, 100);
          const overWidth = plan.isOverCapacity
            ? Math.min((plan.overflowKg / plan.totalCakeKg) * 100, 45)
            : 0;
          const normalScale = plan.isOverCapacity ? 100 - overWidth : capWidth;

          return (
            <div
              key={plan.bakingDate}
              className={`rounded-xl border p-5 shadow-sm ${
                plan.isOverCapacity
                  ? 'bg-red-50/30 border-red-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                      plan.isOverCapacity
                        ? 'bg-red-100 text-red-600'
                        : 'bg-blue-50 text-blue-600'
                    }`}
                  >
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{plan.dayLabel}</h3>
                    <div className="text-xs text-slate-500">
                      {plan.orders.length} order(s)
                      {plan.browniesCount > 0 && ` · ${plan.browniesCount} Brownies`}
                      {plan.cupcakesCount > 0 && ` · ${plan.cupcakesCount} Cupcakes`}
                      {plan.cookieJarsCount > 0 && ` · ${plan.cookieJarsCount} Cookie Jars`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div
                      className={`text-sm font-bold ${
                        plan.isOverCapacity ? 'text-red-600' : 'text-slate-900'
                      }`}
                    >
                      {plan.totalCakeKg} / {plan.maxCapacityKg} kg cakes ({plan.utilizationPct}%)
                    </div>
                    <div className="text-xs text-slate-500">
                      {plan.isOverCapacity
                        ? `Overflow: +${plan.overflowKg} kg`
                        : `${plan.remainingCapacityKg} kg capacity remaining`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Stacked Capacity Bar */}
              <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex border border-slate-200 mb-4">
                <div
                  style={{ width: `${normalScale}%` }}
                  className="bg-blue-600 h-full transition-all"
                  title={`Within capacity: ${plan.withinCapacityKg} kg`}
                />
                {plan.isOverCapacity && (
                  <div
                    style={{ width: `${overWidth}%` }}
                    className="bg-red-600 h-full transition-all"
                    title={`Overflow: +${plan.overflowKg} kg`}
                  />
                )}
              </div>

              {/* Warnings */}
              {plan.warnings.length > 0 && (
                <div className="space-y-2 mb-4">
                  {plan.warnings.map((w, idx) => {
                    const isOverflow = w.startsWith('OVER CAPACITY');
                    return (
                      <div
                        key={idx}
                        className={`rounded-lg px-3 py-2 text-xs flex items-start gap-2 border ${
                          isOverflow
                            ? 'bg-red-50 border-red-200 text-red-900 font-semibold'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        {isOverflow ? (
                          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <span>{w}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Day Orders Table */}
              <div className="overflow-x-auto bg-white rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase tracking-wider">
                      <th className="py-2 px-3">Order</th>
                      <th className="py-2 px-3">Customer</th>
                      <th className="py-2 px-3">Items</th>
                      <th className="py-2 px-3">Cake (kg)</th>
                      <th className="py-2 px-3">Method</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">24h Notice Check</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {plan.orders.map((o) => (
                      <tr key={o.orderId} className={o.capacityOverflowFlag ? 'bg-red-50/50' : ''}>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{o.orderId}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{o.customer}</td>
                        <td className="py-2.5 px-3 text-slate-700">{o.itemsSummary}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{o.cakeWeightKg} kg</td>
                        <td className="py-2.5 px-3 text-slate-700">{o.fulfillmentSummary}</td>
                        <td className="py-2.5 px-3">
                          <StatusBadge label={o.status} />
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{o.noticeStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
