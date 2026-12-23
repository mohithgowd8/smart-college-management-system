import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { Student } from '../../types/models';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { exportToCsv } from '../../lib/csv';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Input, Select } from '../../components/ui/Input';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { ErrorBanner, LoadingState } from '../../components/ui/StatCard';

const emptyForm = {
  rollNumber: '',
  name: '',
  branch: 'CSE',
  academicYear: '2026-27',
  year: 4,
  semester: 7,
  section: 'A',
  email: '',
  phone: '',
  guardianPhone: '',
  cgpa: 8.0,
  backlogs: 0,
  skills: '',
  status: 'Active' as Student['status'],
};

export const StudentManagement: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [semFilter, setSemFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [viewing, setViewing] = useState<Student | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setStudents(await dataService.getStudents());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(
    () => students.filter((s) => semFilter === 'All' || String(s.semester) === semFilter),
    [students, semFilter],
  );

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      rollNumber: s.rollNumber, name: s.name, branch: s.branch,
      academicYear: s.academicYear, year: s.year, semester: s.semester, section: s.section,
      email: s.email, phone: s.phone, guardianPhone: s.guardianPhone,
      cgpa: s.cgpa, backlogs: s.backlogs, skills: s.skills, status: s.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await dataService.updateStudent(editing.id, {
          ...form, year: Number(form.year), semester: Number(form.semester),
          cgpa: Number(form.cgpa), backlogs: Number(form.backlogs),
        });
        toast.success(`Updated student ${form.rollNumber}.`);
      } else {
        await dataService.createStudent({
          ...form, departmentId: user?.departmentId || undefined,
          year: Number(form.year), semester: Number(form.semester),
          cgpa: Number(form.cgpa), backlogs: Number(form.backlogs),
        });
        toast.success(`Added student ${form.rollNumber}.`);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save student record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dataService.deleteStudent(deleteTarget.id);
      toast.success(`Deleted ${deleteTarget.rollNumber}.`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete student.');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<Student>[] = [
    { key: 'rollNumber', label: 'Roll No', sortable: true, render: (r) => <span className="font-mono text-xs font-semibold text-[#20252B]">{r.rollNumber}</span> },
    {
      key: 'name', label: 'Student', sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.name}</p>
          <p className="text-xs text-slate-500">{r.email}</p>
        </div>
      ),
    },
    { key: 'semester', label: 'Year / Sem', sortable: true, sortValue: (r) => r.semester, render: (r) => <span className="text-xs text-slate-700">Y{r.year} · Sem {r.semester} ({r.section})</span> },
    { key: 'cgpa', label: 'CGPA', sortable: true, render: (r) => <span className="font-semibold text-slate-900">{r.cgpa.toFixed(2)}</span> },
    { key: 'backlogs', label: 'Backlogs', sortable: true, render: (r) => <Badge variant={r.backlogs > 0 ? 'red' : 'green'}>{r.backlogs}</Badge> },
    { key: 'phone', label: 'Contact', render: (r) => <span className="text-xs text-slate-600">{r.phone}</span> },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge> },
    {
      key: 'actions', label: 'Actions', className: 'text-right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => setViewing(r)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer" aria-label={`View ${r.name}`}>
            <Eye className="h-4 w-4" />
          </button>
          <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-[#7B8490] hover:bg-[#E5F4EF] hover:text-[#16866A] transition-colors cursor-pointer" aria-label={`Edit ${r.name}`}>
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={() => setDeleteTarget(r)} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer" aria-label={`Delete ${r.name}`}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState label="Loading students..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <Card>
      <CardHeader
        title="Student Management"
        subtitle={`${filtered.length} students enrolled in your department`}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                exportToCsv('department-students', [
                  { key: 'rollNumber', label: 'Roll Number' },
                  { key: 'name', label: 'Name' },
                  { key: 'branch', label: 'Branch' },
                  { key: 'academicYear', label: 'Academic Year' },
                  { key: 'year', label: 'Year' },
                  { key: 'semester', label: 'Semester' },
                  { key: 'section', label: 'Section' },
                  { key: 'email', label: 'Email' },
                  { key: 'phone', label: 'Phone' },
                  { key: 'cgpa', label: 'CGPA' },
                  { key: 'backlogs', label: 'Backlogs' },
                  { key: 'status', label: 'Status' },
                ], filtered as unknown as Record<string, unknown>[])
              }
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="h-3.5 w-3.5" /> Add Student
            </Button>
          </>
        }
      />

      <DataTable
        rows={filtered}
        columns={columns}
        searchPlaceholder="Search roll no, name, email, skills..."
        searchKeys={[(r) => r.rollNumber, (r) => r.name, (r) => r.email, (r) => r.skills]}
        toolbarExtra={
          <Select value={semFilter} onChange={(e) => setSemFilter(e.target.value)} className="w-40 py-1.5 text-xs">
            <option value="All">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <option key={sem} value={String(sem)}>Semester {sem}</option>
            ))}
          </Select>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Student: ${editing.rollNumber}` : 'Add Student'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Roll Number" placeholder="e.g. 24CSE001" value={form.rollNumber} disabled={Boolean(editing)} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} required />
            <Input label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="Academic Year" placeholder="2026-27" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} required />
            <Input label="Branch" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} required />
            <Select label="Year" value={String(form.year)} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}>
              {[1, 2, 3, 4].map((y) => <option key={y} value={y}>Year {y}</option>)}
            </Select>
            <Select label="Semester" value={String(form.semester)} onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </Select>
            <Input label="Section" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} required />
            <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Student['status'] })}>
              <option value="Active">Active</option>
              <option value="Detained">Detained</option>
              <option value="Graduated">Graduated</option>
            </Select>
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <Input label="Student Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            <Input label="Guardian Phone" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} required />
            <Input label="CGPA" type="number" step="0.01" min="0" max="10" value={String(form.cgpa)} onChange={(e) => setForm({ ...form, cgpa: Number(e.target.value) })} required />
            <Input label="Active Backlogs" type="number" min="0" value={String(form.backlogs)} onChange={(e) => setForm({ ...form, backlogs: Number(e.target.value) })} required />
            <Input label="Skills (comma-separated)" placeholder="React, SQL, Python" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Add Student'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing ? viewing.name : ''} subtitle={viewing?.rollNumber} size="md">
        {viewing && (
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-slate-500">Branch</dt><dd className="font-medium text-slate-900">{viewing.branch}</dd></div>
            <div><dt className="text-xs text-slate-500">Academic Year</dt><dd className="font-medium text-slate-900">{viewing.academicYear}</dd></div>
            <div><dt className="text-xs text-slate-500">Year / Semester</dt><dd className="font-medium text-slate-900">Year {viewing.year} · Sem {viewing.semester} ({viewing.section})</dd></div>
            <div><dt className="text-xs text-slate-500">Status</dt><dd><Badge variant={statusBadgeVariant(viewing.status)}>{viewing.status}</Badge></dd></div>
            <div><dt className="text-xs text-slate-500">CGPA</dt><dd className="font-semibold text-slate-900">{viewing.cgpa.toFixed(2)}</dd></div>
            <div><dt className="text-xs text-slate-500">Backlogs</dt><dd className="font-medium text-slate-900">{viewing.backlogs}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-slate-500">Email</dt><dd className="font-medium text-slate-900">{viewing.email}</dd></div>
            <div><dt className="text-xs text-slate-500">Phone</dt><dd className="font-medium text-slate-900">{viewing.phone}</dd></div>
            <div><dt className="text-xs text-slate-500">Guardian Phone</dt><dd className="font-medium text-slate-900">{viewing.guardianPhone}</dd></div>
            <div className="col-span-2">
              <dt className="text-xs text-slate-500 mb-1">Technical Skills</dt>
              <dd className="flex flex-wrap gap-1.5">
                {viewing.skills ? viewing.skills.split(',').map((sk) => (
                  <Badge key={sk.trim()} variant="blue">{sk.trim()}</Badge>
                )) : <span className="text-xs text-slate-400">Not listed</span>}
              </dd>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Student Record"
        message={`Are you sure you want to delete ${deleteTarget?.name} (${deleteTarget?.rollNumber})? Linked attendance, fee, and application records will be affected.`}
      />
    </Card>
  );
};
