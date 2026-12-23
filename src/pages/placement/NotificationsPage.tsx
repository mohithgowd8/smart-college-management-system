import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { Announcement, UserRole } from '../../types/models';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../lib/format';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/ui/StatCard';

const defaultExpiry = () => {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().slice(0, 10);
};

export const NotificationsPage: React.FC = () => {
  const toast = useToast();
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [form, setForm] = useState({
    title: '',
    message: '',
    category: 'Placement' as Announcement['category'],
    priority: 'High' as Announcement['priority'],
    targetRoles: ['hod', 'faculty', 'placement'] as UserRole[],
    expiryDate: defaultExpiry(),
    published: true,
  });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await dataService.getAnnouncements());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({
      title: '', message: '', category: 'Placement', priority: 'High',
      targetRoles: ['hod', 'faculty', 'placement'], expiryDate: defaultExpiry(), published: true,
    });
    setModalOpen(true);
  };

  const openEdit = (a: Announcement) => {
    setEditing(a);
    setForm({
      title: a.title, message: a.message, category: a.category, priority: a.priority,
      targetRoles: a.targetRoles, expiryDate: a.expiryDate, published: a.published,
    });
    setModalOpen(true);
  };

  const toggleRole = (role: UserRole) => {
    setForm((prev) => ({
      ...prev,
      targetRoles: prev.targetRoles.includes(role)
        ? prev.targetRoles.filter((r) => r !== role)
        : [...prev.targetRoles, role],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.targetRoles.length === 0) {
      toast.error('Select at least one target portal.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await dataService.updateAnnouncement(editing.id, form);
        toast.success('Notification updated.');
      } else {
        await dataService.createAnnouncement(form);
        toast.success(form.published ? 'Notification published to selected portals.' : 'Draft saved.');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save notification.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (a: Announcement) => {
    try {
      await dataService.updateAnnouncement(a.id, { published: !a.published });
      toast.success(a.published ? 'Notification unpublished.' : 'Notification published.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await dataService.deleteAnnouncement(deleteTarget.id);
      toast.success('Notification deleted.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete notification.');
    }
  };

  if (loading) return <LoadingState label="Loading placement notifications..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <Card>
      <CardHeader
        title="Placement Notifications & Announcements"
        subtitle="Published notifications appear instantly in the top-bar Notification Center across targeted portals"
        actions={
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-3.5 w-3.5" /> New Notification
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState title="No notifications yet" description="Create an announcement to inform departments and staff." />
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((a) => {
            const expired = a.expiryDate < new Date().toISOString().slice(0, 10);
            return (
              <div key={a.id} className="p-5 flex flex-wrap items-start justify-between gap-4 hover:bg-slate-50/70">
                <div className="flex-1 min-w-[260px]">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <Badge variant={statusBadgeVariant(a.priority)}>{a.priority}</Badge>
                    <Badge variant="navy">{a.category}</Badge>
                    <Badge variant={a.published && !expired ? 'green' : 'slate'}>
                      {expired ? 'Expired' : a.published ? 'Published' : 'Draft'}
                    </Badge>
                    <span className="text-[11px] text-slate-400">Expires {formatDate(a.expiryDate)}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{a.title}</h4>
                  <p className="text-sm text-slate-600 mt-1">{a.message}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span>Audience:</span>
                    {a.targetRoles.map((r) => (
                      <Badge key={r} variant="blue">{r.toUpperCase()}</Badge>
                    ))}
                    <span className="ml-2">· By {a.createdByName}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant="secondary" onClick={() => togglePublish(a)}>
                    {a.published ? 'Unpublish' : 'Publish'}
                  </Button>
                  <button onClick={() => openEdit(a)} className="p-1.5 rounded-lg text-[#7B8490] hover:bg-[#E5F4EF] hover:text-[#16866A] transition-colors cursor-pointer" aria-label="Edit notification">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => setDeleteTarget(a)} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer" aria-label="Delete notification">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Notification' : 'Create Notification'} size="md">
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <Textarea label="Announcement Message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Announcement['category'] })}>
              <option value="Placement">Placement</option>
              <option value="Academic">Academic</option>
              <option value="Fee">Fee</option>
              <option value="Urgent">Urgent</option>
              <option value="General">General</option>
            </Select>
            <Select label="Priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Announcement['priority'] })}>
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </Select>
          </div>
          <Input label="Expiry Date" type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} required />
          <div>
            <p className="text-xs font-medium text-slate-700 mb-2">Target Portals</p>
            <div className="flex flex-wrap gap-2">
              {(['hod', 'faculty', 'ao', 'placement'] as UserRole[]).map((role) => (
                <label key={role} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium cursor-pointer">
                  <input type="checkbox" checked={form.targetRoles.includes(role)} onChange={() => toggleRole(role)} className="accent-[#16866A]" />
                  {role.toUpperCase()}
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="accent-[#16866A]" />
            Publish immediately
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Create Notification'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Notification"
        message={`Remove "${deleteTarget?.title}" permanently?`}
      />
    </Card>
  );
};
