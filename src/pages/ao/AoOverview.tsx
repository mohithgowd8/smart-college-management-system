import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Receipt, Wallet } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { AoAnalytics } from '../../types/models';
import { formatCurrency } from '../../lib/format';
import { Card, CardHeader } from '../../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/ui/StatCard';

const PIE_COLORS = ['#0f2140', '#2563eb', '#10b981', '#f59e0b', '#6366f1'];

export const AoOverview: React.FC = () => {
  const [data, setData] = useState<AoAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await dataService.getAoAnalytics());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load financial analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState label="Calculating fee analytics..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Fees Billed" value={formatCurrency(data.totalFees)} helper={`${data.totalRecords} student records`} icon={Wallet} tone="navy" />
        <StatCard label="Total Collections" value={formatCurrency(data.totalCollected)} helper={`${data.collectionRate}% collection rate`} icon={CheckCircle2} tone="green" />
        <StatCard label="Pending Dues" value={formatCurrency(data.totalPending)} helper={`${data.partialCount} partial · ${data.unpaidCount} unpaid`} icon={AlertTriangle} tone="red" />
        <StatCard label="Verified Transactions" value={data.totalTransactions} helper={`${data.paidCount} accounts fully paid`} icon={Receipt} tone="blue" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Department-wise Fee Collection" subtitle="Collected vs pending dues (INR)" />
          <div className="p-4 h-72">
            {data.deptBreakdown.length === 0 ? (
              <EmptyState title="No department fee data" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.deptBreakdown} margin={{ top: 10, right: 16, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="department" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip formatter={(val: number) => formatCurrency(val)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Collections by Payment Method" subtitle="Verified payment ledger breakdown" />
          <div className="p-4 h-72">
            {data.methodBreakdown.length === 0 ? (
              <EmptyState title="No verified transactions yet" description="Record verified payments to populate this chart." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.methodBreakdown}
                    dataKey="amount"
                    nameKey="paymentMethod"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ paymentMethod, percent }) => `${paymentMethod} (${Math.round(percent * 100)}%)`}
                  >
                    {data.methodBreakdown.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => formatCurrency(val)} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
