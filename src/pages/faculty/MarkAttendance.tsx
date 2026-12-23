import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Save } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { Student, StudentAttendance, Subject } from '../../types/models';
import { useToast } from '../../context/ToastContext';
import { exportToCsv } from '../../lib/csv';
import { formatDate, todayIso } from '../../lib/format';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/ui/StatCard';

export const MarkAttendance: React.FC = () => {
  const toast = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [history, setHistory] = useState<StudentAttendance[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [marks, setMarks] = useState<Record<string, 'Present' | 'Absent'>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadBase = async () => {
    setLoading(true);
    setError('');
    try {
      const [subs, stus] = await Promise.all([
        dataService.getSubjects(),
        dataService.getStudents(),
      ]);
      setSubjects(subs);
      setStudents(stus);
      if (subs.length > 0 && !selectedSubjectId) {
        setSelectedSubjectId(subs[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load classes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBase();
  }, []);

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId) || null;
  const classStudents = useMemo(
    () => (activeSubject ? students.filter((st) => st.semester === activeSubject.semester) : []),
    [students, activeSubject],
  );

  const loadHistory = async (subId: string) => {
    if (!subId) return;
    try {
      const list = await dataService.getStudentAttendance({ subjectId: subId });
      setHistory(list);
      const nextMarks: Record<string, 'Present' | 'Absent'> = {};
      for (const st of students) {
        const existing = list.find((r) => r.studentId === st.id && r.date === date);
        nextMarks[st.id] = existing?.status || 'Present';
      }
      setMarks(nextMarks);
    } catch {
      // ignore non-critical refresh error
    }
  };

  useEffect(() => {
    if (selectedSubjectId) void loadHistory(selectedSubjectId);
  }, [selectedSubjectId, date, students.length]);

  const markAll = (status: 'Present' | 'Absent') => {
    const next: Record<string, 'Present' | 'Absent'> = {};
    for (const st of classStudents) next[st.id] = status;
    setMarks((prev) => ({ ...prev, ...next }));
  };

  const handleSave = async () => {
    if (!selectedSubjectId || classStudents.length === 0) return;
    setSaving(true);
    try {
      await dataService.markStudentAttendanceBulk(
        selectedSubjectId,
        date,
        classStudents.map((st) => ({ studentId: st.id, status: marks[st.id] || 'Present' })),
      );
      toast.success(`Saved attendance for ${activeSubject?.code} on ${date}.`);
      await loadHistory(selectedSubjectId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading class roster..." />;
  if (error) return <ErrorBanner message={error} onRetry={loadBase} />;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Mark Student Attendance"
          subtitle="Select subject and date, then toggle Present or Absent"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Select value={selectedSubjectId} onChange={(e) => setSelectedSubjectId(e.target.value)} className="w-56 py-1.5 text-xs">
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>{sub.code} — {sub.name} (Sem {sub.semester})</option>
                ))}
              </Select>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40 py-1.5 text-xs" />
            </div>
          }
        />

        {classStudents.length === 0 ? (
          <EmptyState title="No students in this semester" description="Students enrolled in the selected subject's semester appear here." />
        ) : (
          <>
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-600">
                Roster: <strong>{classStudents.length}</strong> students · Present:{' '}
                <strong className="text-emerald-700">
                  {classStudents.filter((st) => (marks[st.id] || 'Present') === 'Present').length}
                </strong>{' '}
                · Absent:{' '}
                <strong className="text-rose-700">
                  {classStudents.filter((st) => marks[st.id] === 'Absent').length}
                </strong>
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => markAll('Present')}>All Present</Button>
                <Button size="sm" variant="secondary" onClick={() => markAll('Absent')}>All Absent</Button>
                <Button size="sm" onClick={handleSave} loading={saving}>
                  <Save className="h-3.5 w-3.5" /> Save Attendance
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="px-5 py-3">Roll No</th>
                    <th className="px-5 py-3">Student Name</th>
                    <th className="px-5 py-3">Section</th>
                    <th className="px-5 py-3 text-right">Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {classStudents.map((st) => {
                    const status = marks[st.id] || 'Present';
                    return (
                      <tr key={st.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono text-xs font-semibold text-[#0f2140]">{st.rollNumber}</td>
                        <td className="px-5 py-3 font-medium text-slate-900">{st.name}</td>
                        <td className="px-5 py-3 text-xs text-slate-500">Section {st.section}</td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            {(['Present', 'Absent'] as const).map((s) => {
                              const active = status === s;
                              const cls = active
                                ? s === 'Present'
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-rose-600 text-white border-rose-600'
                                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50';
                              return (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => setMarks((prev) => ({ ...prev, [st.id]: s }))}
                                  className={`px-3 py-1 rounded-md text-xs font-medium border inline-flex items-center gap-1 cursor-pointer ${cls}`}
                                >
                                  {active && <Check className="h-3 w-3" />}
                                  {s}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <Card>
        <CardHeader
          title={`Attendance History — ${activeSubject?.code || ''}`}
          subtitle={`${history.length} total student session records`}
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                exportToCsv(`attendance-${activeSubject?.code || 'class'}`, [
                  { key: 'date', label: 'Date' },
                  { key: 'rollNumber', label: 'Roll Number' },
                  { key: 'studentName', label: 'Student Name' },
                  { key: 'subjectCode', label: 'Subject' },
                  { key: 'status', label: 'Status' },
                ], history as unknown as Record<string, unknown>[])
              }
            >
              <Download className="h-3.5 w-3.5" /> Export Report
            </Button>
          }
        />
        {history.length === 0 ? (
          <EmptyState title="No history yet" description="Save attendance above to begin tracking history." />
        ) : (
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Roll No</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {history.slice(0, 50).map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-5 py-2.5 text-xs text-slate-600">{formatDate(r.date)}</td>
                    <td className="px-5 py-2.5 font-mono text-xs font-semibold text-[#0f2140]">{r.rollNumber}</td>
                    <td className="px-5 py-2.5 text-slate-800">{r.studentName}</td>
                    <td className="px-5 py-2.5"><Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge></td>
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
