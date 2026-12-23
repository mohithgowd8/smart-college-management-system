import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Award, Briefcase, Building2, Trophy, Users } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { JobNotification, PlacementAnalytics } from '../../types/models';
import { formatDate } from '../../lib/format';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/ui/StatCard';

export const PlacementOverview: React.FC = () => {
  const [data, setData] = useState<PlacementAnalytics | null>(null);
  const [jobs, setJobs] = useState<JobNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [analytics, jobList] = await Promise.all([
        dataService.getPlacementAnalytics(),
        dataService.getJobNotifications(),
      ]);
      setData(analytics);
      setJobs(jobList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load placement analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState label="Loading placement dashboard..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Top 4 Pastel KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total Companies" value={data.totalCompanies} helper="Recruiting partners" icon={Building2} tone="green" tinted />
        <StatCard label="Active Jobs" value={data.activeJobs} helper={`${data.totalJobs} total drives`} icon={Briefcase} tone="blue" tinted />
        <StatCard label="Registrations" value={data.totalRegistrations} helper={`${data.shortlisted} shortlisted`} icon={Users} tone="amber" tinted />
        <StatCard label="Selected" value={data.selected} helper={`${data.activeAnnouncements} active notices`} icon={Award} tone="navy" tinted />
      </div>

      {/* Recent Jobs + Campus Placements Banner matching reference */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Recent Jobs"
            subtitle="Active campus placement drives"
            actions={
              <Link to="/placement/jobs" className="text-xs font-semibold text-[#078765] hover:underline inline-flex items-center gap-1">
                View All <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          <div className="divide-y divide-[#EEF3F1]">
            {jobs.length === 0 ? (
              <EmptyState title="No job drives yet" description="Post a company opportunity to start student registrations." />
            ) : (
              jobs.slice(0, 5).map((j) => (
                <div key={j.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F4F7F6]/70">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-[#073B35] text-[#5FE0B5] font-bold text-xs flex items-center justify-center shrink-0">
                      {j.companyName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#182522] truncate">
                        {j.jobRole} – {j.companyName}
                      </p>
                      <p className="text-xs text-[#78847F] truncate">
                        {j.salaryPackage} · {j.jobLocation} · Due {formatDate(j.applicationDeadline)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={statusBadgeVariant(j.status)}>{j.status}</Badge>
                    <Link
                      to="/placement/registrations"
                      className="px-3.5 py-1.5 rounded-lg bg-[#078765] hover:bg-[#066E53] text-white text-xs font-semibold transition-colors"
                    >
                      Manage
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <div className="xl:col-span-5 space-y-6">
          {/* Campus Placements Trophy Highlight Card matching reference */}
          <div className="rounded-2xl bg-gradient-to-br from-[#DDF5EC] via-[#E8FAF3] to-[#C8EEDF] border border-[#BBE5D5] p-6 flex items-center gap-5 shadow-[0_6px_20px_-8px_rgba(7,135,101,0.2)]">
            <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center shrink-0">
              <Trophy className="h-9 w-9 text-[#D99A00]" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#073B35] tracking-tight">Campus Placements</h3>
              <p className="text-xs text-[#073B35]/80 mt-0.5">Building Better Futures Together...</p>
              <p className="text-xs font-semibold text-[#078765] mt-2">
                {data.selected} students selected · {data.shortlisted} in final rounds
              </p>
            </div>
          </div>

          <Card>
            <CardHeader title="Company-wise Pipeline" subtitle="Registered, shortlisted, and selected" />
            <div className="p-4 h-[235px]">
              {data.byCompany.length === 0 ? (
                <EmptyState title="No application data yet" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.byCompany} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E0E8E5" vertical={false} />
                    <XAxis dataKey="companyName" tick={{ fontSize: 11, fill: '#78847F' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#78847F' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E0E8E5', fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="registered" name="Registered" fill="#073B35" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="shortlisted" name="Shortlisted" fill="#E3A008" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="selected" name="Selected" fill="#078765" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
