import React, { useEffect, useMemo, useState } from 'react';
import { dataService } from '../../services/dataService';
import type { Student, StudentAttendance } from '../../types/models';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Select } from '../../components/ui/Input';
import { ErrorBanner, LoadingState } from '../../components/ui/StatCard';

export const AcademicInfo: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<StudentAttendance[]>([]);
  const [semFilter, setSemFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [stus, att] = await Promise.all([
        dataService.getStudents(),
        dataService.getStudentAttendance(),
      ]);
      setStudents(stus);
      setAttendance(att);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student academic records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const enriched = useMemo(() => {
    return students
      .filter((s) => semFilter === 'All' || String(s.semester) === semFilter)
      .map((s) => {
        const rows = attendance.filter((a) => a.studentId === s.id);
        const present = rows.filter((a) => a.status === 'Present').length;
        const pct = rows.length > 0 ? Math.round((present / rows.length) * 100) : null;
        return { ...s, attendancePct: pct, classesTracked: rows.length };
      });
  }, [students, attendance, semFilter]);

  type Row = (typeof enriched)[number];
  const columns: ColumnDef<Row>[] = [
    { key: 'rollNumber', label: 'Roll No', sortable: true, render: (r) => <span className="font-mono text-xs font-semibold text-[#073B35]">{r.rollNumber}</span> },
    { key: 'name', label: 'Student', sortable: true, render: (r) => <div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.email}</p></div> },
    { key: 'semester', label: 'Semester', sortable: true, render: (r) => <span className="text-xs text-slate-700">Sem {r.semester} ({r.section})</span> },
    { key: 'cgpa', label: 'CGPA', sortable: true, render: (r) => <span className="font-semibold text-slate-900">{r.cgpa.toFixed(2)}</span> },
    { key: 'backlogs', label: 'Backlogs', sortable: true, render: (r) => <Badge variant={r.backlogs > 0 ? 'red' : 'green'}>{r.backlogs}</Badge> },
    {
      key: 'attendancePct', label: 'Attendance %', sortable: true, sortValue: (r) => r.attendancePct ?? -1,
      render: (r) =>
        r.attendancePct === null ? (
          <span className="text-xs text-slate-400">No sessions</span>
        ) : (
          <Badge variant={r.attendancePct >= 75 ? 'green' : 'red'}>
            {r.attendancePct}% ({r.classesTracked})
          </Badge>
        ),
    },
    { key: 'status', label: 'Status', render: (r) => <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge> },
  ];

  if (loading) return <LoadingState label="Loading academic information..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <Card>
      <CardHeader
        title="Authorized Student Academic Information"
        subtitle="Department-scoped read-only view with live calculated attendance percentages"
      />
      <DataTable
        rows={enriched}
        columns={columns}
        searchPlaceholder="Search roll no, name, skills..."
        searchKeys={[(r) => r.rollNumber, (r) => r.name, (r) => r.skills]}
        toolbarExtra={
          <Select value={semFilter} onChange={(e) => setSemFilter(e.target.value)} className="w-40 py-1.5 text-xs">
            <option value="All">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <option key={sem} value={String(sem)}>Semester {sem}</option>
            ))}
          </Select>
        }
      />
    </Card>
  );
};
