import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, BookOpen, CalendarCheck, GraduationCap, Users } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { HodAnalytics } from '../../types/models';
import { formatDate } from '../../lib/format';
import { Badge, Card, CardHeader } from '../../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/ui/StatCard';

export const HodOverview: React.FC = () => {
  const [data, setData] = useState<HodAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await dataService.getHodAnalytics());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load department analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState label="Calculating department analytics..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard label="Total Students" value={data.totalStudents} helper="Enrolled in department" icon={GraduationCap} tone="navy" />
        <StatCard label="Total Faculty" value={data.totalFaculty} helper="Active department staff" icon={Users} tone="blue" />
        <StatCard label="Staff Attendance" value={`${data.staffAttendancePct}%`} helper="Cumulative present rate" icon={CalendarCheck} tone="green" />
        <StatCard label="Student Attendance" value={`${data.studentAttendancePct}%`} helper="Across marked sessions" icon={CalendarCheck} tone="amber" />
        <StatCard label="Avg Syllabus" value={`${data.avgSyllabusCompletion}%`} helper={`${data.placementSelected} students placed`} icon={BookOpen} tone="blue" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Subject-wise Performance" subtitle="Attendance percentage vs syllabus completion" />
          <div className="p-4 h-72">
            {data.subjectPerformance.length === 0 ? (
              <EmptyState title="No subjects yet" description="Add subjects to track performance metrics." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.subjectPerformance} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E9ED" />
                  <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#7B8490' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#7B8490' }} unit="%" />
                  <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E7E9ED', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="syllabusCompletion" name="Syllabus %" fill="#20252B" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="attendancePct" name="Attendance %" fill="#16866A" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Daily Student Attendance Trend" subtitle="Department percentage over recent marked dates" />
          <div className="p-4 h-72">
            {data.dailyStudentTrend.length === 0 ? (
              <EmptyState title="No attendance records" description="Attendance trends appear after faculty mark classes." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.dailyStudentTrend} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E9ED" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#7B8490' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#7B8490' }} unit="%" />
                  <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E7E9ED', fontSize: 12 }} />
                  <Line type="monotone" dataKey="percentage" name="Present %" stroke="#16866A" strokeWidth={2.5} dot={{ r: 4, fill: '#16866A', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent Absent Student Records"
          subtitle="Latest recorded absences requiring follow-up"
          actions={
            <Badge variant="navy">
              <Award className="h-3 w-3 mr-1" /> {data.placementSelected} Placed
            </Badge>
          }
        />
        {data.recentAbsent.length === 0 ? (
          <EmptyState title="No recent absences" description="All marked students were present." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Roll Number</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {data.recentAbsent.map((r, i) => (
                  <tr key={`${r.date}-${r.rollNumber}-${i}`} className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-slate-600">{formatDate(r.date)}</td>
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">{r.rollNumber}</td>
                    <td className="px-5 py-3 text-slate-800 font-medium">{r.studentName}</td>
                    <td className="px-5 py-3"><Badge variant="blue">{r.subjectCode}</Badge></td>
                    <td className="px-5 py-3"><Badge variant="red">Absent</Badge></td>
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
