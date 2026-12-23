import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CalendarCheck,
  ClipboardCheck,
  FileBarChart2,
  GraduationCap,
  Plus,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { AuditLog, HodAnalytics } from '../../types/models';
import { formatDate, formatDateTime } from '../../lib/format';
import { Badge, Card, CardHeader } from '../../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/ui/StatCard';

export const HodOverview: React.FC = () => {
  const [data, setData] = useState<HodAnalytics | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [analytics, auditLogs] = await Promise.all([
        dataService.getHodAnalytics(),
        dataService.getAuditLogs(5).catch(() => [] as AuditLog[]),
      ]);
      setData(analytics);
      setLogs(auditLogs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load department analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState label="Loading HOD dashboard..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Top 4 Pastel Tinted KPI Cards matching reference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Students" value={data.totalStudents} helper="Enrolled in department" icon={GraduationCap} tone="green" tinted />
        <StatCard label="Total Faculty" value={data.totalFaculty} helper="Active teaching staff" icon={Users} tone="blue" tinted />
        <StatCard label="Staff Attendance" value={`${data.staffAttendancePct}%`} helper="Cumulative present rate" icon={UserCheck} tone="amber" tinted />
        <StatCard label="Student Attendance" value={`${data.studentAttendancePct}%`} helper={`${data.avgSyllabusCompletion}% avg syllabus`} icon={CalendarCheck} tone="navy" tinted />
      </div>

      {/* Attendance Overview + Quick Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-8">
          <CardHeader
            title="Attendance Overview"
            subtitle="Daily student attendance percentage across recent marked sessions"
            actions={<Badge variant="blue">{data.placementSelected} Placed</Badge>}
          />
          <div className="p-5 h-[300px]">
            {data.dailyStudentTrend.length === 0 ? (
              <EmptyState title="No attendance records" description="Attendance trends appear after faculty mark classes." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.dailyStudentTrend} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E0E8E5" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#78847F' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#78847F' }} unit="%" axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E0E8E5', fontSize: 12 }} />
                  <Bar dataKey="percentage" name="Attendance %" fill="#078765" radius={[6, 6, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="xl:col-span-4 flex flex-col">
          <CardHeader title="Quick Actions" subtitle="Jump straight into core tasks" />
          <div className="p-5 flex flex-col gap-3 flex-1 justify-center">
            {[
              { to: '/hod/students', label: 'Add / Manage Students', icon: UserPlus, primary: true },
              { to: '/hod/staff', label: 'Add / Manage Faculty', icon: Plus, primary: false },
              { to: '/hod/staff-attendance', label: 'Mark Staff Attendance', icon: ClipboardCheck, primary: false },
              { to: '/hod/student-attendance', label: 'View Attendance Reports', icon: FileBarChart2, primary: false },
            ].map((a) => {
              const Icon = a.icon;
              return (
                <Link
                  key={a.to}
                  to={a.to}
                  className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all border ${
                    a.primary
                      ? 'bg-[#078765] text-white border-[#078765] hover:bg-[#066E53] shadow-[0_6px_14px_-4px_rgba(7,135,101,0.45)]'
                      : 'bg-[#F4F7F6] text-[#073B35] border-[#E0E8E5] hover:bg-[#DDF5EC] hover:border-[#BEE7D8]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {a.label}
                  </span>
                  <ArrowRight className="h-4 w-4 opacity-70" />
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Subject Performance + Recent Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-7">
          <CardHeader title="Subject-wise Performance" subtitle="Attendance rate vs syllabus completion" />
          <div className="p-5 space-y-4">
            {data.subjectPerformance.length === 0 ? (
              <EmptyState title="No subjects yet" description="Add subjects to track department metrics." />
            ) : (
              data.subjectPerformance.map((s) => (
                <div key={s.code} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Badge variant="navy">{s.code}</Badge>
                      <span className="font-semibold text-[#182522] truncate">{s.name}</span>
                    </div>
                    <span className="text-[#78847F] shrink-0">
                      Syllabus <strong className="text-[#073B35]">{s.syllabusCompletion}%</strong> · Att{' '}
                      <strong className="text-[#078765]">{s.attendancePct}%</strong>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#EEF3F1] overflow-hidden flex">
                    <div className="h-full bg-[#078765] rounded-full transition-all" style={{ width: `${s.syllabusCompletion}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="Recent Activities"
            subtitle="Live audit & absent records"
            actions={
              <Link to="/hod/student-attendance" className="text-xs font-semibold text-[#078765] hover:underline inline-flex items-center gap-1">
                View All <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="divide-y divide-[#EEF3F1]">
            {logs.length > 0 ? (
              logs.map((l) => (
                <div key={l.id} className="px-5 py-3 flex items-start justify-between gap-3 hover:bg-[#F4F7F6]/70">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant={l.action === 'DELETE' ? 'red' : l.action === 'CREATE' ? 'green' : 'blue'}>{l.action}</Badge>
                      <span className="text-xs font-semibold text-[#182522] truncate">{l.actorName}</span>
                    </div>
                    <p className="text-xs text-[#78847F] mt-1 line-clamp-1">{l.summary}</p>
                  </div>
                  <span className="text-[11px] text-[#78847F] shrink-0">{formatDateTime(l.createdAt)}</span>
                </div>
              ))
            ) : data.recentAbsent.slice(0, 5).map((r, i) => (
              <div key={`${r.date}-${r.rollNumber}-${i}`} className="px-5 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#182522]">{r.studentName} ({r.rollNumber})</p>
                  <p className="text-[11px] text-[#78847F]">Marked absent in {r.subjectCode}</p>
                </div>
                <span className="text-[11px] text-[#78847F]">{formatDate(r.date)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
