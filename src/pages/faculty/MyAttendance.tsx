import React, { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { StaffAttendance } from '../../types/models';
import { currentMonthIso, formatDate } from '../../lib/format';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/ui/StatCard';

export const MyAttendance: React.FC = () => {
  const [month, setMonth] = useState(currentMonthIso());
  const [records, setRecords] = useState<StaffAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setRecords(await dataService.getStaffAttendance({ month }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load personal attendance.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [month]);

  const present = records.filter((r) => r.status === 'Present').length;
  const absent = records.filter((r) => r.status === 'Absent').length;
  const leave = records.filter((r) => r.status === 'Leave').length;
  const pct = records.length > 0 ? Math.round((present / records.length) * 100) : 0;

  if (loading) return <LoadingState label="Loading your attendance..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Attendance %" value={`${pct}%`} helper={`${records.length} days recorded`} icon={CalendarCheck} tone="blue" />
        <StatCard label="Present Days" value={present} helper={month} icon={CheckCircle2} tone="green" />
        <StatCard label="Absent Days" value={absent} helper={month} icon={XCircle} tone="red" />
        <StatCard label="Leave Days" value={leave} helper={month} icon={Clock} tone="amber" />
      </div>

      <Card>
        <CardHeader
          title="My Monthly Attendance Log"
          subtitle="Read-only record maintained by your Head of Department"
          actions={<Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40 py-1.5 text-xs" />}
        />
        {records.length === 0 ? (
          <EmptyState title="No records for this month" description="Your HOD has not marked attendance for this month yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-medium text-slate-800">{formatDate(r.date)}</td>
                    <td className="px-5 py-3"><Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge></td>
                    <td className="px-5 py-3 text-xs text-slate-500">{r.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
