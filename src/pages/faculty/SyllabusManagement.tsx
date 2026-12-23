import React, { useEffect, useState } from 'react';
import { Download, Edit3 } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { Subject, SyllabusReport } from '../../types/models';
import { useToast } from '../../context/ToastContext';
import { exportToCsv } from '../../lib/csv';
import { formatDate, todayIso } from '../../lib/format';
import { Badge, Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/ui/StatCard';

export const SyllabusManagement: React.FC = () => {
  const toast = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [reports, setReports] = useState<SyllabusReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState<Subject | null>(null);
  const [completedUnits, setCompletedUnits] = useState(0);
  const [totalUnits, setTotalUnits] = useState(5);
  const [topicSummary, setTopicSummary] = useState('');
  const [reportDate, setReportDate] = useState(todayIso());
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [subs, reps] = await Promise.all([
        dataService.getSubjects(),
        dataService.getSyllabusReports(),
      ]);
      setSubjects(subs);
      setReports(reps);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load syllabus data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openUpdate = (sub: Subject) => {
    setSelected(sub);
    setCompletedUnits(sub.completedUnits);
    setTotalUnits(sub.totalUnits);
    setTopicSummary(sub.syllabusNotes || '');
    setReportDate(todayIso());
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await dataService.updateSyllabusProgress(selected.id, {
        totalUnits: Number(totalUnits),
        completedUnits: Number(completedUnits),
        syllabusNotes: topicSummary,
        topicSummary,
        reportDate,
      });
      toast.success(`Updated syllabus progress for ${selected.code} & generated report.`);
      setSelected(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update syllabus.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading syllabus progress..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {subjects.length === 0 ? (
          <Card className="col-span-full"><EmptyState title="No subjects found" description="No courses are currently assigned to your department." /></Card>
        ) : (
          subjects.map((sub) => (
            <Card key={sub.id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="navy">{sub.code}</Badge>
                  <Badge variant="blue">Sem {sub.semester} · {sub.credits} Cr</Badge>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-3">{sub.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">Instructor: {sub.facultyName || 'Unassigned'}</p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-600 font-medium">Completion</span>
                    <span className="font-bold text-slate-900">{sub.completionPercentage}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${sub.completionPercentage >= 75 ? 'bg-emerald-500' : sub.completionPercentage >= 50 ? 'bg-blue-600' : 'bg-amber-500'}`}
                      style={{ width: `${sub.completionPercentage}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                    <span>Total: <strong>{sub.totalUnits}</strong> units</span>
                    <span className="text-emerald-700">Done: <strong>{sub.completedUnits}</strong></span>
                    <span className="text-amber-700">Pending: <strong>{sub.pendingUnits}</strong></span>
                  </div>
                </div>

                {sub.syllabusNotes && (
                  <p className="text-xs text-slate-600 mt-3 pt-3 border-t border-slate-100 line-clamp-2">{sub.syllabusNotes}</p>
                )}
              </div>

              <Button size="sm" variant="secondary" onClick={() => openUpdate(sub)} className="w-full">
                <Edit3 className="h-3.5 w-3.5" /> Update Progress &amp; Report
              </Button>
            </Card>
          ))
        )}
      </div>

      <Card>
        <CardHeader
          title="Syllabus Report History"
          subtitle={`${reports.length} submitted reports in your department`}
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                exportToCsv('syllabus-reports', [
                  { key: 'reportDate', label: 'Report Date' },
                  { key: 'subjectCode', label: 'Subject Code' },
                  { key: 'subjectName', label: 'Subject Name' },
                  { key: 'totalUnits', label: 'Total Units' },
                  { key: 'completedUnits', label: 'Completed Units' },
                  { key: 'pendingUnits', label: 'Pending Units' },
                  { key: 'completionPercentage', label: 'Completion %' },
                  { key: 'topicSummary', label: 'Topic Summary' },
                  { key: 'submittedByName', label: 'Submitted By' },
                ], reports as unknown as Record<string, unknown>[])
              }
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          }
        />
        {reports.length === 0 ? (
          <EmptyState title="No reports yet" description="Update a subject's progress above to generate a syllabus report." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3 text-center">Units (Done/Total)</th>
                  <th className="px-5 py-3">Progress</th>
                  <th className="px-5 py-3">Topic Summary</th>
                  <th className="px-5 py-3">Submitted By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-xs text-slate-600 whitespace-nowrap">{formatDate(r.reportDate)}</td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <Badge variant="navy">{r.subjectCode}</Badge>
                      <span className="ml-2 text-slate-800 font-medium">{r.subjectName}</span>
                    </td>
                    <td className="px-5 py-3 text-center font-medium text-slate-800">{r.completedUnits} / {r.totalUnits}</td>
                    <td className="px-5 py-3"><Badge variant={r.completionPercentage >= 75 ? 'green' : 'amber'}>{r.completionPercentage}%</Badge></td>
                    <td className="px-5 py-3 text-xs text-slate-600 max-w-md">{r.topicSummary}</td>
                    <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap">{r.submittedByName || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `Update Syllabus: ${selected.code}` : ''} subtitle={selected?.name} size="md">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Total Units" type="number" min="1" max="20" value={String(totalUnits)} onChange={(e) => setTotalUnits(Number(e.target.value))} required />
            <Input label="Completed Units" type="number" min="0" max={String(totalUnits)} value={String(completedUnits)} onChange={(e) => setCompletedUnits(Number(e.target.value))} required />
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700 flex justify-between">
            <span>Pending units: <strong>{Math.max(0, totalUnits - completedUnits)}</strong></span>
            <span>Completion: <strong>{totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0}%</strong></span>
          </div>
          <Input label="Report Date" type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} required />
          <Textarea label="Topics Covered / Notes" placeholder="Summarize topics completed in this update..." value={topicSummary} onChange={(e) => setTopicSummary(e.target.value)} required />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save &amp; Submit Report</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
