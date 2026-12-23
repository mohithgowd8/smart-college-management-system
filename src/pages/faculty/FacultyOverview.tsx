import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck, CheckSquare, GraduationCap } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dataService } from '../../services/dataService';
import type { FacultyAnalytics } from '../../types/models';
import { formatDate } from '../../lib/format';
import { Badge, Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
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

  if (loading) return <LoadingState label="Loading faculty workspace..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Assigned Subjects" value={data.assignedSubjectsCount} helper="Active this semester" icon={BookOpen} tone="navy" />
        <StatCard label="Avg Syllabus Progress" value={`${data.avgSyllabusCompletion}%`} helper="Across assigned courses" icon={CheckSquare} tone="blue" />
        <StatCard label="My Attendance" value={`${data.myAttendancePct}%`} helper={`${data.myPresentDays}/${data.myTotalDays} days · ${data.myLeaves} leave`} icon={CalendarCheck} tone="green" />
        <StatCard label="Dept Students" value={data.departmentStudents} helper="Authorized to view" icon={GraduationCap} tone="amber" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Syllabus Completion by Subject"
            subtitle="Percentage of completed units"
            actions={
              <Link to="/faculty/syllabus">
                <Button size="sm" variant="secondary">Update Progress</Button>
              </Link>
            }
          />
          <div className="p-4 h-72">
            {data.subjects.length === 0 ? (
              <EmptyState title="No subjects assigned" description="Contact your HOD to assign subjects." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.subjects} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E9ED" />
                  <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#7B8490' }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#7B8490' }} />
                  <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E7E9ED', fontSize: 12 }} />
                  <Bar dataKey="completionPercentage" name="Completed %" fill="#16866A" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recent Syllabus Reports"
            subtitle="Latest submitted progress snapshots"
            actions={
              <Link to="/faculty/mark-attendance">
                <Button size="sm">Mark Class Attendance</Button>
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {data.recentReports.length === 0 ? (
              <EmptyState title="No reports submitted" description="Update any subject's progress to generate a report." />
            ) : (
              data.recentReports.map((r) => (
                <div key={r.id} className="px-5 py-3.5 hover:bg-slate-50">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="navy">{r.subjectCode}</Badge>
                      <span className="text-sm font-medium text-slate-900">{r.subjectName}</span>
                    </div>
                    <Badge variant={r.completionPercentage >= 75 ? 'green' : 'amber'}>{r.completionPercentage}%</Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{r.topicSummary}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {r.completedUnits}/{r.totalUnits} units · Reported {formatDate(r.reportDate)}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
