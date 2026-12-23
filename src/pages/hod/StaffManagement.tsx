import React, { useEffect, useMemo, useState } from 'react';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { Faculty } from '../../types/models';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { exportToCsv } from '../../lib/csv';
import { formatDate, todayIso } from '../../lib/format';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Input, Select } from '../../components/ui/Input';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { ErrorBanner, LoadingState } from '../../components/ui/StatCard';

const emptyForm = {
  staffId: '',
  name: '',
  designation: 'Assistant Professor',
  email: '',
  phone: '',
  employmentType: 'Permanent' as Faculty['employmentType'],
  joiningDate: todayIso(),
  qualification: '',
  specialization: '',
  status: 'Active' as Faculty['status'],
};

export const StaffManagement: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [staff, setStaff] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Faculty | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Faculty | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setStaff(await dataService.getFaculty());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load staff records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(
    () =>
      staff.filter((s) => {
        if (statusFilter !== 'All' && s.status !== statusFilter) return false;
        if (typeFilter !== 'All' && s.employmentType !== typeFilter) return false;
        return true;
      }),
    [staff, statusFilter, typeFilter],
  );

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (item: Faculty) => {
    setEditing(item);
    setForm({
      staffId: item.staffId,
      name: item.name,
      designation: item.designation,
      email: item.email,
      phone: item.phone,
      employmentType: item.employmentType,
      joiningDate: item.joiningDate,
      qualification: item.qualification,
      specialization: item.specialization,
      status: item.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await dataService.updateFaculty(editing.id, form);
        toast.success(`Updated staff member ${form.name}.`);
      } else {
        await dataService.createFaculty({ ...form, departmentId: user?.departmentId || undefined });
        toast.success(`Added staff member ${form.name}.`);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save staff record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dataService.deleteFaculty(deleteTarget.id);
      toast.success(`Removed ${deleteTarget.name}.`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove staff record.');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<Faculty>[] = [
    { key: 'staffId', label: 'Staff ID', sortable: true, render: (r) => <span className="font-mono text-xs font-semibold text-[#073B35]">{r.staffId}</span> },
    {
      key: 'name', label: 'Faculty Member', sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.name}</p>
          <p className="text-xs text-slate-500">{r.designation}</p>
        </div>
      ),
    },
    {
      key: 'email', label: 'Contact',
      render: (r) => (
        <div className="text-xs">
          <p className="text-slate-700">{r.email}</p>
          <p className="text-slate-500">{r.phone}</p>
        </div>
      ),
    },
    {
      key: 'qualification', label: 'Qualification & Area',
      render: (r) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{r.qualification}</p>
          <p className="text-slate-500">{r.specialization}</p>
        </div>
      ),
    },
    { key: 'employmentType', label: 'Type', sortable: true, render: (r) => <Badge variant="blue">{r.employmentType}</Badge> },
    { key: 'joiningDate', label: 'Joined', sortable: true, render: (r) => <span className="text-xs text-slate-600">{formatDate(r.joiningDate)}</span> },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge> },
    {
      key: 'actions', label: 'Actions', className: 'text-right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-[#78847F] hover:bg-[#DDF5EC] hover:text-[#078765] transition-colors cursor-pointer" aria-label={`Edit ${r.name}`}>
            <Pencil className="h-4 w-4" />
          </button>
          <button onClick={() => setDeleteTarget(r)} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer" aria-label={`Delete ${r.name}`}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState label="Loading staff directory..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <Card>
      <CardHeader
        title="Staff Management"
        subtitle={`${filtered.length} faculty members in your department`}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                exportToCsv('department-staff', [
                  { key: 'staffId', label: 'Staff ID' },
                  { key: 'name', label: 'Name' },
                  { key: 'designation', label: 'Designation' },
                  { key: 'email', label: 'Email' },
                  { key: 'phone', label: 'Phone' },
                  { key: 'employmentType', label: 'Employment Type' },
                  { key: 'joiningDate', label: 'Joining Date' },
                  { key: 'qualification', label: 'Qualification' },
                  { key: 'specialization', label: 'Specialization' },
                  { key: 'status', label: 'Status' },
                ], filtered as unknown as Record<string, unknown>[])
              }
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="h-3.5 w-3.5" /> Add Staff
            </Button>
          </>
        }
      />

      <DataTable
        rows={filtered}
        columns={columns}
        searchPlaceholder="Search ID, name, email, specialization..."
        searchKeys={[(r) => r.staffId, (r) => r.name, (r) => r.email, (r) => r.specialization, (r) => r.designation]}
        toolbarExtra={
          <>
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-36 py-1.5 text-xs">
              <option value="All">All Types</option>
              <option value="Permanent">Permanent</option>
              <option value="Contract">Contract</option>
              <option value="Visiting">Visiting</option>
            </Select>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-36 py-1.5 text-xs">
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Staff: ${editing.staffId}` : 'Add Department Staff'}
        subtitle="All details are stored in the centralized faculty collection."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Staff ID"
              placeholder="e.g. CSE-F006"
              value={form.staffId}
              disabled={Boolean(editing)}
              onChange={(e) => setForm({ ...form, staffId: e.target.value })}
              required
            />
            <Input label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} required />
            <Input label="Email Address" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <Input label="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            <Select label="Employment Type" value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value as Faculty['employmentType'] })}>
              <option value="Permanent">Permanent</option>
              <option value="Contract">Contract</option>
              <option value="Visiting">Visiting</option>
            </Select>
            <Input label="Joining Date" type="date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} required />
            <Select label="Status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Faculty['status'] })}>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </Select>
            <Input label="Qualification" placeholder="e.g. Ph.D. (CSE)" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} required />
            <Input label="Specialization" placeholder="e.g. Cloud Computing" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} required />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Add Staff Member'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Staff Member"
        message={`Are you sure you want to remove ${deleteTarget?.name} (${deleteTarget?.staffId})? Their attendance records will also be removed.`}
      />
    </Card>
  );
};
