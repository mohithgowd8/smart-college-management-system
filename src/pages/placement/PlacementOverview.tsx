import React, { useEffect, useState } from 'react';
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
import { Award, Briefcase, Building2, UserCheck, Users } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { PlacementAnalytics } from '../../types/models';
import { Card, CardHeader } from '../../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState, StatCard } from '../../components/ui/StatCard';

export const PlacementOverview: React.FC = () => {
  const [data, setData] = useState<PlacementAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await dataService.getPlacementAnalytics());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load placement analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <LoadingState label="Calculating placement metrics..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!data) return null;

  const funnel = [
    { stage: 'Registered', count: data.totalRegistrations },
    { stage: 'Pending Review', count: data.pendingReview },
    { stage: 'Shortlisted', count: data.shortlisted },
    { stage: 'Selected', count: data.selected },
    { stage: 'Rejected', count: data.rejected },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard label="Total Companies" value={data.totalCompanies} helper="Recruiting partners" icon={Building2} tone="navy" />
        <StatCard label="Job Opportunities" value={data.totalJobs} helper={`${data.activeJobs} published`} icon={Briefcase} tone="blue" />
        <StatCard label="Total Registrations" value={data.totalRegistrations} helper={`${data.pendingReview} pending review`} icon={Users} tone="amber" />
        <StatCard label="Shortlisted" value={data.shortlisted} helper="In interview rounds" icon={UserCheck} tone="blue" />
        <StatCard label="Selected Students" value={data.selected} helper={`${data.activeAnnouncements} active notices`} icon={Award} tone="green" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Company-wise Placement Pipeline" subtitle="Registered, shortlisted, and selected counts" />
          <div className="p-4 h-72">
            {data.byCompany.length === 0 ? (
              <EmptyState title="No application data yet" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.byCompany} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="companyName" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="registered" name="Registered" fill="#0f2140" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="shortlisted" name="Shortlisted" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="selected" name="Selected" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Application Status Breakdown" subtitle="Across all active and closed drives" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnel} layout="vertical" margin={{ top: 10, right: 24, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis type="category" dataKey="stage" width={105} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};
