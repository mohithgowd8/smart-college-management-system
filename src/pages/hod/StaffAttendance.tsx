import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Save } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { Faculty, StaffAttendance as StaffAttRecord } from '../../types/models';
import { useToast } from '../../context/ToastContext';
import { exportToCsv } from '../../lib/csv';
import { currentMonthIso, todayIso } from '../../lib/format';
import { Badge, Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/ui/StatCard';

export const StaffAttendance: React.FC = () => {
  const toast = useToast();
  const [tab, setTab] = useState<'daily' | 'monthly'>('daily');
  const [date, setDate] = useState(todayIso());
  const [month, setMonth] = useState(currentMonthIso());
  const [staff, setStaff] = useState<Faculty[]>([]);
  const [records, setRecords] = useState<StaffAttRecord[]>([]);
  const [draft, setDraft] = useState<Record<string, { status: 'Present' | 'Absent' | 'Leave'; remarks: string }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [facList, attList] = await Promise.all([
        dataService.getFaculty(),
        dataService.getStaffAttendance({ month }),
      ]);
      setStaff(facList);
      setRecords(attList);

      const nextDraft: typeof draft = {};
      for (const f of facList) {
        const existing = attList.find((r) => r.facultyId === f.id && r.date === date);
        nextDraft[f.id] = {
          status: existing?.status || 'Present',
          remarks: existing?.remarks || '',
        };
      }
      setDraft(nextDraft);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load staff attendance.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [month]);

  useEffect(() => {
    const nextDraft: typeof draft = {};
    for (const f of staff) {
      const existing = records.find((r) => r.facultyId === f.id && r.date === date);
      nextDraft[f.id] = {
        status: existing?.status || 'Present',
        remarks: existing?.remarks || '',
      };
    }
    setDraft(nextDraft);
  }, [date, staff, records]);

  const handleSaveDaily = async () => {
    if (staff.length === 0) return;
    setSaving(true);
    try {
      const payload = staff.map((f) => ({
        facultyId: f.id,
        status: draft[f.id]?.status || 'Present',
        remarks: draft[f.id]?.remarks || '',
      }));
      await dataService.markStaffAttendanceBulk(date, payload);
      toast.success(`Saved staff attendance for ${date}.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  const monthlySummary = useMemo(() => {
    return staff.map((f) => {
      const rows = records.filter((r) => r.facultyId === f.id);
      const present = rows.filter((r) => r.status === 'Present').length;
      const absent = rows.filter((r) => r.status === 'Absent').length;
      const leave = rows.filter((r) => r.status === 'Leave').length;
      const total = rows.length;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
      return { id: f.id, staffId: f.staffId, name: f.name, designation: f.designation, present, absent, leave, total, percentage };
    });
  }, [staff, records]);

  if (loading) return <LoadingState label="Loading staff attendance..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
          <button
            onClick={() => setTab('daily')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${tab === 'daily' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
          >
            Daily Attendance
          </button>
          <button
            onClick={() => setTab('monthly')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${tab === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
          >
            Monthly Report
          </button>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'daily' ? (
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40 py-1.5 text-xs" />
          ) : (
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40 py-1.5 text-xs" />
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              exportToCsv(`staff-attendance-${month}`, [
                { key: 'staffId', label: 'Staff ID' },
                { key: 'name', label: 'Name' },
                { key: 'present', label: 'Present Days' },
                { key: 'absent', label: 'Absent Days' },
                { key: 'leave', label: 'Leave Days' },
                { key: 'total', label: 'Total Marked' },
                { key: 'percentage', label: 'Attendance %' },
              ], monthlySummary as unknown as Record<string, unknown>[])
            }
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
        </div>
      </div>

      {tab === 'daily' ? (
        <Card>
          <CardHeader
            title={`Mark Staff Attendance — ${date}`}
            subtitle="Choose Present, Absent, or Leave for each faculty member"
            actions={
              <Button size="sm" onClick={handleSaveDaily} loading={saving}>
                <Save className="h-3.5 w-3.5" /> Save Attendance
              </Button>
            }
          />
          {staff.length === 0 ? (
            <EmptyState title="No staff members" description="Add faculty members before marking attendance." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="px-5 py-3">Staff ID</th>
                    <th className="px-5 py-3">Name &amp; Designation</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {staff.map((f) => {
                    const entry = draft[f.id] || { status: 'Present' as const, remarks: '' };
                    return (
                      <tr key={f.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-xs font-semibold text-[#073B35]">{f.staffId}</td>
                        <td className="px-5 py-3">
                          <p className="font-medium text-slate-900">{f.name}</p>
                          <p className="text-xs text-slate-500">{f.designation}</p>
                        </td>
                        <td className="px-5 py-3">
                          <div className="inline-flex gap-1.5">
                            {(['Present', 'Absent', 'Leave'] as const).map((s) => {
                              const active = entry.status === s;
                              const cls = active
                                ? s === 'Present'
                                  ? 'bg-[#078765] text-white border-[#078765]'
                                  : s === 'Absent'
                                    ? 'bg-[#DC2626] text-white border-[#DC2626]'
                                    : 'bg-[#D97706] text-white border-[#D97706]'
                                : 'bg-white text-[#525A65] border-[#E0E8E5] hover:bg-[#F4F7F6]';
                              return (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => setDraft((prev) => ({ ...prev, [f.id]: { ...entry, status: s } }))}
                                  className={`px-2.5 py-1 rounded-md text-xs font-medium border inline-flex items-center gap-1 transition-colors cursor-pointer ${cls}`}
                                >
                                  {active && <Check className="h-3 w-3" />}
                                  {s}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <input
                            type="text"
                            placeholder="Optional note..."
                            value={entry.remarks}
                            onChange={(e) => setDraft((prev) => ({ ...prev, [f.id]: { ...entry, remarks: e.target.value } }))}
                            className="w-full max-w-xs rounded-lg border border-[#E0E8E5] px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#078765]/20 focus:border-[#078765]"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        <Card>
          <CardHeader title={`Monthly Staff Attendance Report — ${month}`} subtitle="Calculated from recorded daily attendance" />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3">Staff ID</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3 text-center">Present</th>
                  <th className="px-5 py-3 text-center">Absent</th>
                  <th className="px-5 py-3 text-center">Leave</th>
                  <th className="px-5 py-3 text-center">Total Marked</th>
                  <th className="px-5 py-3">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {monthlySummary.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-[#073B35]">{r.staffId}</td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{r.name}</p>
                      <p className="text-xs text-slate-500">{r.designation}</p>
                    </td>
                    <td className="px-5 py-3 text-center text-emerald-700 font-semibold">{r.present}</td>
                    <td className="px-5 py-3 text-center text-rose-700 font-semibold">{r.absent}</td>
                    <td className="px-5 py-3 text-center text-amber-700 font-semibold">{r.leave}</td>
                    <td className="px-5 py-3 text-center text-slate-600">{r.total}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${r.percentage >= 85 ? 'bg-emerald-500' : r.percentage >= 70 ? 'bg-amber-500' : 'bg-rose-500'}`}
                            style={{ width: `${r.percentage}%` }}
                          />
                        </div>
                        <Badge variant={r.percentage >= 85 ? 'green' : r.percentage >= 70 ? 'amber' : 'red'}>
                          {r.percentage}%
                        </Badge>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
