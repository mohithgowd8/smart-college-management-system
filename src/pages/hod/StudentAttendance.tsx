import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { StudentAttendance as StudentAttRecord, Subject } from '../../types/models';
import { exportToCsv } from '../../lib/csv';
import { currentMonthIso, formatDate } from '../../lib/format';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Input, Select } from '../../components/ui/Input';
import { ErrorBanner, LoadingState } from '../../components/ui/StatCard';

export const StudentAttendance: React.FC = () => {
  const [month, setMonth] = useState(currentMonthIso());
  const [subjectId, setSubjectId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [records, setRecords] = useState<StudentAttRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [subs, att] = await Promise.all([
        dataService.getSubjects(),
        dataService.getStudentAttendance({
          month,
          subjectId: subjectId || undefined,
          status: statusFilter || undefined,
        }),
      ]);
      setSubjects(subs);
      setRecords(att);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student attendance.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [month, subjectId, statusFilter]);

  const subjectSummary = useMemo(() => {
    return subjects.map((sub) => {
      const rows = records.filter((r) => r.subjectId === sub.id);
      const present = rows.filter((r) => r.status === 'Present').length;
      const absent = rows.filter((r) => r.status === 'Absent').length;
      const pct = rows.length > 0 ? Math.round((present / rows.length) * 100) : 0;
      return { id: sub.id, code: sub.code, name: sub.name, total: rows.length, present, absent, pct };
    });
  }, [subjects, records]);

  const columns: ColumnDef<StudentAttRecord>[] = [
    { key: 'date', label: 'Date', sortable: true, render: (r) => <span className="text-xs text-slate-600">{formatDate(r.date)}</span> },
    { key: 'rollNumber', label: 'Roll No', sortable: true, render: (r) => <span className="font-mono text-xs font-semibold text-[#20252B]">{r.rollNumber}</span> },
    { key: 'studentName', label: 'Student', sortable: true, render: (r) => <span className="font-medium text-slate-900">{r.studentName}</span> },
    { key: 'subjectCode', label: 'Subject', sortable: true, render: (r) => <Badge variant="blue">{r.subjectCode}</Badge> },
    { key: 'semester', label: 'Sem / Sec', render: (r) => <span className="text-xs text-slate-600">Sem {r.semester} · {r.section}</span> },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge> },
  ];

  if (loading) return <LoadingState label="Loading attendance records..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {subjectSummary.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex items-center justify-between">
              <Badge variant="navy">{s.code}</Badge>
              <span className="text-lg font-bold text-slate-900">{s.pct}%</span>
            </div>
            <p className="text-xs font-medium text-slate-700 mt-2 truncate">{s.name}</p>
            <p className="text-[11px] text-slate-500 mt-1">{s.present} present · {s.absent} absent ({s.total} marked)</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Student Attendance Register"
          subtitle="Filter subject-wise, monthly, or isolate absent student records"
          actions={
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                exportToCsv(`student-attendance-${month}`, [
                  { key: 'date', label: 'Date' },
                  { key: 'rollNumber', label: 'Roll Number' },
                  { key: 'studentName', label: 'Student' },
                  { key: 'subjectCode', label: 'Subject' },
                  { key: 'semester', label: 'Semester' },
                  { key: 'status', label: 'Status' },
                ], records as unknown as Record<string, unknown>[])
              }
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          }
        />

        <DataTable
          rows={records}
          columns={columns}
          searchPlaceholder="Search roll no, student, subject..."
          searchKeys={[(r) => r.rollNumber, (r) => r.studentName, (r) => r.subjectCode]}
          toolbarExtra={
            <>
              <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-36 py-1.5 text-xs" />
              <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="w-40 py-1.5 text-xs">
                <option value="">All Subjects</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>{sub.code} - {sub.name}</option>
                ))}
              </Select>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-32 py-1.5 text-xs">
                <option value="">All Status</option>
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
              </Select>
            </>
          }
        />
      </Card>
    </div>
  );
};
