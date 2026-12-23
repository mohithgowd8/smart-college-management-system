import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowRight, CheckCircle2, IndianRupee, Receipt } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { AoAnalytics, FeeTransaction } from '../../types/models';
import { formatCurrency, formatDate } from '../../lib/format';
import { Badge, Card, CardHeader } from '../../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/ui/StatCard';

export const AoOverview: React.FC = () => {
  const [data, setData] = useState<AoAnalytics | null>(null);
  const [receipts, setReceipts] = useState<FeeTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [analytics, txs] = await Promise.all([
        dataService.getAoAnalytics(),
        dataService.getFeeTransactions(),
      ]);
      setData(analytics);
      setReceipts(txs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load financial analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState label="Loading fee dashboard..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return null;

  // Build real cumulative collection trend from verified feeTransactions sorted chronologically
  const sortedTxs = [...receipts].sort((a, b) => a.paidAt.localeCompare(b.paidAt));
  let cumulative = 0;
  const trendData = sortedTxs.map((tx) => {
    cumulative += tx.amount;
    return {
      date: formatDate(tx.paidAt),
      collected: cumulative,
      amount: tx.amount,
    };
  });

  return (
    <div className="space-y-6">
      {/* 3 Prominent Tinted KPI Cards matching CampusFlow reference */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="Total Fees" value={formatCurrency(data.totalFees)} helper={`${data.totalRecords} student fee accounts`} icon={IndianRupee} tone="navy" tinted />
        <StatCard label="Collected" value={formatCurrency(data.totalCollected)} helper={`${data.collectionRate}% collection rate · ${data.totalTransactions} receipts`} icon={CheckCircle2} tone="green" tinted />
        <StatCard label="Pending" value={formatCurrency(data.totalPending)} helper={`${data.partialCount} partial · ${data.unpaidCount} unpaid`} icon={AlertTriangle} tone="red" tinted />
      </div>

      {/* Fee Collection Trend */}
      <Card>
        <CardHeader
          title="Fee Collection Trend"
          subtitle="Cumulative verified collections across all payment receipts (INR)"
          actions={
            <Link to="/ao/fees" className="text-xs font-semibold text-[#078765] hover:underline inline-flex items-center gap-1">
              Manage Fees <ArrowRight className="h-3 w-3" />
            </Link>
          }
        />
        <div className="p-5 h-[290px]">
          {trendData.length === 0 ? (
            <EmptyState title="No verified collections yet" description="Record verified payments to visualize collection trends." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 20, left: 6, bottom: 0 }}>
                <defs>
                  <linearGradient id="emeraldFeeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#078765" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#078765" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E0E8E5" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#78847F' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: '#78847F' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val: number) => formatCurrency(val)} contentStyle={{ borderRadius: 12, borderColor: '#E0E8E5', fontSize: 12 }} />
                <Area type="monotone" dataKey="collected" name="Cumulative Collected" stroke="#078765" strokeWidth={2.5} fill="url(#emeraldFeeGrad)" dot={{ r: 4, fill: '#078765', stroke: '#fff', strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      {/* Recent Fee Receipts + Department Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-6">
          <CardHeader
            title="Recent Fee Receipts"
            subtitle="Verified transaction history"
            actions={
              <Link to="/ao/reports" className="text-xs font-semibold text-[#078765] hover:underline inline-flex items-center gap-1">
                View All <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="divide-y divide-[#EEF3F1]">
            {receipts.length === 0 ? (
              <EmptyState title="No receipts issued" description="Verified payments generate receipts automatically." />
            ) : (
              receipts.slice(0, 5).map((tx) => (
                <div key={tx.id} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F4F7F6]/70">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-xl bg-[#DDF5EC] text-[#078765] flex items-center justify-center shrink-0">
                      <Receipt className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#182522] truncate">
                        {tx.receiptNumber} · {tx.rollNumber}
                      </p>
                      <p className="text-[11px] text-[#78847F] truncate">
                        {tx.studentName} · <Badge variant="blue" className="text-[10px] px-1.5 py-0">{tx.paymentMethod}</Badge>
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#078765]">{formatCurrency(tx.amount)}</p>
                    <p className="text-[10px] text-[#78847F]">{formatDate(tx.paidAt)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="xl:col-span-6">
          <CardHeader title="Department-wise Collection" subtitle="Collected vs pending dues (INR)" />
          <div className="p-5 h-[280px]">
            {data.deptBreakdown.length === 0 ? (
              <EmptyState title="No department fee data" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.deptBreakdown} margin={{ top: 10, right: 16, left: 6, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E0E8E5" vertical={false} />
                  <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#78847F' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: '#78847F' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val: number) => formatCurrency(val)} contentStyle={{ borderRadius: 12, borderColor: '#E0E8E5', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="collected" name="Collected" fill="#078765" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  <Bar dataKey="pending" name="Pending" fill="#DC2626" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
