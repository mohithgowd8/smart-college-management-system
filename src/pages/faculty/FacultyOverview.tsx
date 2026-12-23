import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarCheck, CheckSquare, ClipboardCheck, GraduationCap } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { FacultyAnalytics } from '../../types/models';
import { formatDate } from '../../lib/format';
import { Badge, Card, CardHeader } from '../../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/ui/StatCard';

export const FacultyOverview: React.FC = () => {
  const [data, setData] = useState<FacultyAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await dataService.getFacultyAnalytics());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load faculty overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState label="Loading faculty dashboard..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Top 4 Tinted KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="My Students" value={data.departmentStudents} helper="Authorized to view" icon={GraduationCap} tone="green" tinted />
        <StatCard label="Subjects" value={data.assignedSubjectsCount} helper="Active this semester" icon={BookOpen} tone="blue" tinted />
        <StatCard label="My Attendance" value={`${data.myAttendancePct}%`} helper={`${data.myPresentDays}/${data.myTotalDays} days · ${data.myLeaves} leave`} icon={CalendarCheck} tone="amber" tinted />
        <StatCard label="Syllabus" value={`${data.avgSyllabusCompletion}%`} helper="Average completion" icon={CheckSquare} tone="navy" tinted />
      </div>

      {/* My Subjects Progress Bars + Quick Activities matching reference */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-7">
          <CardHeader
            title="My Subjects"
            subtitle="Syllabus completion progress across assigned courses"
            actions={
              <Link to="/faculty/syllabus" className="text-xs font-semibold text-[#078765] hover:underline inline-flex items-center gap-1">
                Update All <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="p-5 space-y-5">
            {data.subjects.length === 0 ? (
              <EmptyState title="No subjects assigned" description="Contact your HOD to assign subjects." />
            ) : (
              data.subjects.map((sub) => {
                const barColor =
                  sub.completionPercentage >= 75
                    ? 'bg-[#078765]'
                    : sub.completionPercentage >= 55
                      ? 'bg-[#0A5249]'
                      : 'bg-[#E3A008]';
                return (
                  <div key={sub.id} className="grid grid-cols-12 items-center gap-3">
                    <div className="col-span-5 sm:col-span-4 min-w-0">
                      <p className="text-sm font-semibold text-[#182522] truncate">{sub.name}</p>
                      <p className="text-[11px] text-[#78847F]">{sub.code} · {sub.completedUnits}/{sub.totalUnits} units</p>
                    </div>
                    <div className="col-span-5 sm:col-span-6">
                      <div className="h-2.5 rounded-full bg-[#EEF3F1] overflow-hidden">
                        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${sub.completionPercentage}%` }} />
                      </div>
                    </div>
                    <div className="col-span-2 text-right text-xs font-bold text-[#073B35]">
                      {sub.completionPercentage}%
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <div className="xl:col-span-5 space-y-6">
          <Card>
            <CardHeader title="Quick Activities" subtitle="Fast access to daily faculty actions" />
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                to="/faculty/mark-attendance"
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-[#DDF5EC] hover:bg-[#CBEEDF] border border-[#BBE5D5] text-[#073B35] text-sm font-semibold transition-colors text-center"
              >
                <ClipboardCheck className="h-5 w-5 text-[#078765]" />
                Mark Attendance
              </Link>
              <Link
                to="/faculty/syllabus"
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-[#F4F7F6] hover:bg-[#DDF5EC]/70 border border-[#E0E8E5] text-[#073B35] text-sm font-semibold transition-colors text-center"
              >
                <BookOpen className="h-5 w-5 text-[#078765]" />
                View Syllabus
              </Link>
              <Link
                to="/faculty/my-attendance"
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-[#F4F7F6] hover:bg-[#DDF5EC]/70 border border-[#E0E8E5] text-[#073B35] text-sm font-semibold transition-colors text-center"
              >
                <CalendarCheck className="h-5 w-5 text-[#078765]" />
                My Attendance
              </Link>
              <Link
                to="/faculty/academics"
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-[#F4F7F6] hover:bg-[#DDF5EC]/70 border border-[#E0E8E5] text-[#073B35] text-sm font-semibold transition-colors text-center"
              >
                <GraduationCap className="h-5 w-5 text-[#078765]" />
                Student Details
              </Link>
            </div>
          </Card>

          <Card>
            <CardHeader title="Recent Syllabus Reports" subtitle="Latest submitted progress snapshots" />
            <div className="divide-y divide-[#EEF3F1]">
              {data.recentReports.length === 0 ? (
                <EmptyState title="No reports submitted" description="Update a subject's progress to generate a report." />
              ) : (
                data.recentReports.slice(0, 3).map((r) => (
                  <div key={r.id} className="px-5 py-3 hover:bg-[#F4F7F6]/70">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="navy">{r.subjectCode}</Badge>
                        <span className="text-xs font-semibold text-[#182522] truncate">{r.subjectName}</span>
                      </div>
                      <Badge variant={r.completionPercentage >= 75 ? 'green' : 'amber'}>{r.completionPercentage}%</Badge>
                    </div>
                    <p className="text-[11px] text-[#78847F] mt-1 line-clamp-1">{r.topicSummary}</p>
                    <p className="text-[10px] text-[#98A49F] mt-0.5">{formatDate(r.reportDate)}</p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
