import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { ApplicationStatus, JobApplication, JobNotification, Student } from '../../types/models';
import { useToast } from '../../context/ToastContext';
import { exportToCsv } from '../../lib/csv';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Input, Select } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/ui/StatCard';

export const RegistrationsPage: React.FC = () => {
  const toast = useToast();
  const [jobs, setJobs] = useState<JobNotification[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [tab, setTab] = useState<'applications' | 'eligible'>('applications');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [regModal, setRegModal] = useState(false);
  const [regJobId, setRegJobId] = useState('');
  const [regStuId, setRegStuId] = useState('');
  const [regRemarks, setRegRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [jbs, stus, apps] = await Promise.all([
        dataService.getJobNotifications(),
        dataService.getStudents(),
        dataService.getJobApplications({
          notificationId: selectedJobId || undefined,
          status: statusFilter || undefined,
        }),
      ]);
      setJobs(jbs);
      setStudents(stus);
      setApplications(apps);
      if (!regJobId && jbs.length > 0) setRegJobId(jbs[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student registrations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [selectedJobId, statusFilter]);

  const activeJobForEligibility = jobs.find((j) => j.id === (selectedJobId || regJobId)) || jobs[0] || null;
  const eligibleStudents = useMemo(() => {
    if (!activeJobForEligibility) return [];
    return students.filter(
      (s) =>
        s.status === 'Active' &&
        activeJobForEligibility.eligibleDepartments.includes(s.departmentId) &&
        s.cgpa >= activeJobForEligibility.minCgpa &&
        s.backlogs <= activeJobForEligibility.maxBacklogs,
    );
  }, [students, activeJobForEligibility]);

  const handleStatusChange = async (app: JobApplication, status: ApplicationStatus) => {
    try {
      await dataService.updateApplicationStatus(app.id, status);
      toast.success(`${app.rollNumber} updated to ${status}.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await dataService.registerStudentForJob({
        notificationId: regJobId,
        studentId: regStuId,
        remarks: regRemarks,
      });
      toast.success('Student registered for job drive.');
      setRegModal(false);
      setRegRemarks('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration rejected by eligibility rules.');
    } finally {
      setSaving(false);
    }
  };

  const appCols: ColumnDef<JobApplication>[] = [
    { key: 'rollNumber', label: 'Roll No', sortable: true, render: (r) => <span className="font-mono text-xs font-semibold text-[#20252B]">{r.rollNumber}</span> },
    {
      key: 'studentName', label: 'Student', sortable: true,
      render: (r) => <div><p className="font-medium text-slate-900">{r.studentName}</p><p className="text-xs text-slate-500">{r.departmentCode || r.departmentId} · CGPA {r.cgpa.toFixed(2)}</p></div>,
    },
    {
      key: 'companyName', label: 'Drive', sortable: true,
      render: (r) => <div><p className="font-medium text-slate-800">{r.companyName}</p><p className="text-xs text-slate-500">{r.jobRole}</p></div>,
    },
    {
      key: 'status', label: 'Pipeline Status', sortable: true,
      render: (r) => (
        <div className="flex items-center gap-2">
          <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge>
          <select
            value={r.status}
            onChange={(e) => handleStatusChange(r, e.target.value as ApplicationStatus)}
            className="text-xs rounded-md border border-slate-200 px-1.5 py-1 bg-white cursor-pointer"
            aria-label={`Change status for ${r.rollNumber}`}
          >
            <option value="Registered">Registered</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="Selected">Selected</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      ),
    },
    { key: 'remarks', label: 'Remarks', render: (r) => <span className="text-xs text-slate-500">{r.remarks || '—'}</span> },
    {
      key: 'actions', label: '', className: 'text-right',
      render: (r) => (
        <button
          onClick={async () => {
            await dataService.deleteJobApplication(r.id);
            toast.info(`Removed registration for ${r.rollNumber}.`);
            await load();
          }}
          className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          aria-label="Remove registration"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

  if (loading) return <LoadingState label="Loading registrations..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <Card>
      <CardHeader
        title="Student Job Registrations & Shortlisting"
        subtitle="Backend verifies CGPA, backlog, and department eligibility before registration"
        actions={
          <>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
              <button onClick={() => setTab('applications')} className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${tab === 'applications' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
                Applications ({applications.length})
              </button>
              <button onClick={() => setTab('eligible')} className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${tab === 'eligible' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
                Eligible Pool ({eligibleStudents.length})
              </button>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                exportToCsv('placement-registrations', [
                  { key: 'rollNumber', label: 'Roll Number' },
                  { key: 'studentName', label: 'Student' },
                  { key: 'departmentCode', label: 'Department' },
                  { key: 'cgpa', label: 'CGPA' },
                  { key: 'companyName', label: 'Company' },
                  { key: 'jobRole', label: 'Role' },
                  { key: 'status', label: 'Status' },
                  { key: 'remarks', label: 'Remarks' },
                ], applications as unknown as Record<string, unknown>[])
              }
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button size="sm" onClick={() => {
              setRegJobId(selectedJobId || jobs[0]?.id || '');
              setRegStuId(students[0]?.id || '');
              setRegModal(true);
            }}>
              <Plus className="h-3.5 w-3.5" /> Register Student
            </Button>
          </>
        }
      />

      {tab === 'applications' ? (
        <DataTable
          rows={applications}
          columns={appCols}
          searchPlaceholder="Search roll no, student, company..."
          searchKeys={[(r) => r.rollNumber, (r) => r.studentName, (r) => r.companyName, (r) => r.jobRole]}
          toolbarExtra={
            <>
              <Select value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)} className="w-52 py-1.5 text-xs">
                <option value="">All Job Drives</option>
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.companyName} — {j.jobRole}</option>)}
              </Select>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-36 py-1.5 text-xs">
                <option value="">All Statuses</option>
                <option value="Registered">Registered</option>
                <option value="Shortlisted">Shortlisted</option>
                <option value="Selected">Selected</option>
                <option value="Rejected">Rejected</option>
              </Select>
            </>
          }
        />
      ) : (
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Showing eligible students for:{' '}
              <strong className="text-slate-900">
                {activeJobForEligibility ? `${activeJobForEligibility.companyName} — ${activeJobForEligibility.jobRole}` : 'Select a job'}
              </strong>
              {activeJobForEligibility && ` (Min CGPA ${activeJobForEligibility.minCgpa}, Max Backlogs ${activeJobForEligibility.maxBacklogs})`}
            </p>
            <Select value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)} className="w-60 py-1.5 text-xs">
              {jobs.map((j) => <option key={j.id} value={j.id}>{j.companyName} — {j.jobRole}</option>)}
            </Select>
          </div>
          {eligibleStudents.length === 0 ? (
            <EmptyState title="No eligible students match" description="Adjust eligibility rules or add students meeting the criteria." />
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Roll No</th>
                    <th className="px-4 py-2.5">Student</th>
                    <th className="px-4 py-2.5">Branch</th>
                    <th className="px-4 py-2.5">CGPA</th>
                    <th className="px-4 py-2.5">Skills</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {eligibleStudents.map((s) => {
                    const already = applications.some((a) => a.studentId === s.id && a.notificationId === activeJobForEligibility?.id);
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#20252B]">{s.rollNumber}</td>
                        <td className="px-4 py-2.5 font-medium text-slate-900">{s.name}</td>
                        <td className="px-4 py-2.5"><Badge variant="navy">{s.branch}</Badge></td>
                        <td className="px-4 py-2.5 font-semibold">{s.cgpa.toFixed(2)}</td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">{s.skills || '—'}</td>
                        <td className="px-4 py-2.5 text-right">
                          {already ? (
                            <Badge variant="green">Registered</Badge>
                          ) : (
                            <Button size="sm" variant="secondary" onClick={async () => {
                              if (!activeJobForEligibility) return;
                              try {
                                await dataService.registerStudentForJob({ notificationId: activeJobForEligibility.id, studentId: s.id });
                                toast.success(`Registered ${s.rollNumber}.`);
                                await load();
                              } catch (err) {
                                toast.error(err instanceof Error ? err.message : 'Failed to register.');
                              }
                            }}>
                              Register
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal open={regModal} onClose={() => setRegModal(false)} title="Register Student for Job Drive" size="md">
        <form onSubmit={handleRegister} className="space-y-4">
          <Select label="Job Drive" value={regJobId} onChange={(e) => setRegJobId(e.target.value)} required>
            {jobs.map((j) => <option key={j.id} value={j.id}>{j.companyName} — {j.jobRole} (CGPA ≥ {j.minCgpa})</option>)}
          </Select>
          <Select label="Student" value={regStuId} onChange={(e) => setRegStuId(e.target.value)} required>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.rollNumber} — {s.name} ({s.branch}, CGPA {s.cgpa}, {s.backlogs} BL)</option>
            ))}
          </Select>
          <Input label="Notes / Remarks" placeholder="Optional note..." value={regRemarks} onChange={(e) => setRegRemarks(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRegModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Register Student</Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
};
