import React, { useEffect, useMemo, useState } from 'react';
import { History, Pencil, Plus, ShieldCheck } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { Department, FeeRecord, FeeTransaction, PaymentMethod, Student } from '../../types/models';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, formatDateTime, todayIso } from '../../lib/format';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/ui/StatCard';

export const FeeManagement: React.FC = () => {
  const toast = useToast();
  const [records, setRecords] = useState<FeeRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Create / Edit Fee Record modal
  const [recordModal, setRecordModal] = useState(false);
  const [editing, setEditing] = useState<FeeRecord | null>(null);
  const [form, setForm] = useState({ studentId: '', academicYear: '2026-27', semester: 7, totalFee: 95000, dueDate: todayIso() });
  const [saving, setSaving] = useState(false);

  // Verified Payment modal
  const [payTarget, setPayTarget] = useState<FeeRecord | null>(null);
  const [payForm, setPayForm] = useState({
    amount: '',
    paymentMethod: 'UPI' as PaymentMethod,
    transactionRef: '',
    paidAt: todayIso(),
    notes: '',
    verified: false,
  });
  const [paying, setPaying] = useState(false);

  // History modal
  const [historyTarget, setHistoryTarget] = useState<FeeRecord | null>(null);
  const [historyRows, setHistoryRows] = useState<FeeTransaction[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [recs, depts, stus] = await Promise.all([
        dataService.getFeeRecords({ departmentId: deptFilter || undefined, paymentStatus: statusFilter || undefined }),
        dataService.getDepartments(),
        dataService.getStudents(),
      ]);
      setRecords(recs);
      setDepartments(depts);
      setStudents(stus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load fee records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [deptFilter, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({ studentId: students[0]?.id || '', academicYear: '2026-27', semester: students[0]?.semester || 7, totalFee: 95000, dueDate: todayIso() });
    setRecordModal(true);
  };

  const openEdit = (rec: FeeRecord) => {
    setEditing(rec);
    setForm({ studentId: rec.studentId, academicYear: rec.academicYear, semester: rec.semester, totalFee: rec.totalFee, dueDate: rec.dueDate });
    setRecordModal(true);
  };

  const openPayment = (rec: FeeRecord) => {
    setPayTarget(rec);
    setPayForm({
      amount: String(rec.pendingAmount),
      paymentMethod: 'UPI',
      transactionRef: '',
      paidAt: todayIso(),
      notes: '',
      verified: false,
    });
  };

  const openHistory = async (rec: FeeRecord) => {
    setHistoryTarget(rec);
    setHistoryLoading(true);
    try {
      setHistoryRows(await dataService.getFeeTransactions(rec.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load payment history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await dataService.updateFeeRecord(editing.id, { totalFee: Number(form.totalFee), dueDate: form.dueDate });
        toast.success(`Updated fee record for ${editing.rollNumber}.`);
      } else {
        await dataService.createFeeRecord({
          studentId: form.studentId, academicYear: form.academicYear,
          semester: Number(form.semester), totalFee: Number(form.totalFee), dueDate: form.dueDate,
        });
        toast.success('Created fee record (starts as Unpaid until verified payment).');
      }
      setRecordModal(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save fee record.');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setPaying(true);
    try {
      const res = await dataService.recordVerifiedPayment(payTarget.id, {
        amount: Number(payForm.amount),
        paymentMethod: payForm.paymentMethod,
        transactionRef: payForm.transactionRef.trim(),
        verified: payForm.verified,
        notes: payForm.notes,
        paidAt: payForm.paidAt,
      });
      toast.success(`Verified payment ${res.transaction.receiptNumber} recorded. Status is now ${res.feeRecord.paymentStatus}.`);
      setPayTarget(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Payment rejected.');
    } finally {
      setPaying(false);
    }
  };

  const summary = useMemo(() => ({
    total: records.reduce((s, r) => s + r.totalFee, 0),
    paid: records.reduce((s, r) => s + r.paidAmount, 0),
    pending: records.reduce((s, r) => s + r.pendingAmount, 0),
  }), [records]);

  const columns: ColumnDef<FeeRecord>[] = [
    { key: 'rollNumber', label: 'Roll No', sortable: true, render: (r) => <span className="font-mono text-xs font-semibold text-[#073B35]">{r.rollNumber}</span> },
    {
      key: 'studentName', label: 'Student', sortable: true,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.studentName}</p>
          <p className="text-xs text-slate-500">{r.departmentCode || r.departmentId} · {r.academicYear} Sem {r.semester}</p>
        </div>
      ),
    },
    { key: 'totalFee', label: 'Total Fee', sortable: true, render: (r) => <span className="font-medium text-slate-800">{formatCurrency(r.totalFee)}</span> },
    { key: 'paidAmount', label: 'Paid', sortable: true, render: (r) => <span className="font-semibold text-emerald-700">{formatCurrency(r.paidAmount)}</span> },
    { key: 'pendingAmount', label: 'Pending Due', sortable: true, render: (r) => <span className={`font-semibold ${r.pendingAmount > 0 ? 'text-rose-600' : 'text-slate-400'}`}>{formatCurrency(r.pendingAmount)}</span> },
    { key: 'dueDate', label: 'Due Date', sortable: true, render: (r) => <span className="text-xs text-slate-600">{formatDate(r.dueDate)}</span> },
    { key: 'paymentStatus', label: 'Status', sortable: true, render: (r) => <Badge variant={statusBadgeVariant(r.paymentStatus)}>{r.paymentStatus}</Badge> },
    {
      key: 'actions', label: 'Actions', className: 'text-right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1">
          {r.pendingAmount > 0 && (
            <Button size="sm" variant="accent" onClick={() => openPayment(r)}>
              <ShieldCheck className="h-3.5 w-3.5" /> Record Payment
            </Button>
          )}
          <button onClick={() => openHistory(r)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer" aria-label="Payment history" title="Payment History">
            <History className="h-4 w-4" />
          </button>
          <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg text-[#78847F] hover:bg-[#DDF5EC] hover:text-[#078765] transition-colors cursor-pointer" aria-label="Edit fee record" title="Edit Fee Record">
            <Pencil className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState label="Loading fee records..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#073B35] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs border border-white/10 shadow-xs">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-4 w-4 text-[#5FE0B5] shrink-0" />
          <span>Payments can <strong>only</strong> be credited through verified transaction records. Manual status overrides are blocked on the backend.</span>
        </div>
        <div className="flex gap-4 font-semibold">
          <span className="text-[#C5CCD6]">Billed: {formatCurrency(summary.total)}</span>
          <span className="text-[#A8DFCA]">Paid: {formatCurrency(summary.paid)}</span>
          <span className="text-[#FCA5A5]">Pending: {formatCurrency(summary.pending)}</span>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Student Fee Records"
          subtitle={`${records.length} fee ledger accounts`}
          actions={
            <Button size="sm" onClick={openAdd}>
              <Plus className="h-3.5 w-3.5" /> Add Fee Record
            </Button>
          }
        />

        <DataTable
          rows={records}
          columns={columns}
          searchPlaceholder="Search by roll number or student name..."
          searchKeys={[(r) => r.rollNumber, (r) => r.studentName]}
          toolbarExtra={
            <>
              <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-36 py-1.5 text-xs">
                <option value="">All Departments</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.code}</option>)}
              </Select>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-36 py-1.5 text-xs">
                <option value="">All Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Unpaid">Unpaid</option>
              </Select>
            </>
          }
        />
      </Card>

      {/* Add / Edit Fee Record */}
      <Modal
        open={recordModal}
        onClose={() => setRecordModal(false)}
        title={editing ? `Edit Fee Record: ${editing.rollNumber}` : 'Create Student Fee Record'}
        subtitle={editing ? 'Only total fee and due date can be edited. Paid amounts require verified transactions.' : 'New fee records automatically start as Unpaid.'}
        size="md"
      >
        <form onSubmit={handleSaveRecord} className="space-y-4">
          {!editing && (
            <>
              <Select label="Student" value={form.studentId} onChange={(e) => {
                const stu = students.find((s) => s.id === e.target.value);
                setForm({ ...form, studentId: e.target.value, semester: stu?.semester || form.semester });
              }} required>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>{s.rollNumber} — {s.name} ({s.branch})</option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Academic Year" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} required />
                <Input label="Semester" type="number" min="1" max="8" value={String(form.semester)} onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })} required />
              </div>
            </>
          )}
          <div className="grid grid-cols-2 gap-4">
            <Input label="Total Fee (INR)" type="number" min="1" value={String(form.totalFee)} onChange={(e) => setForm({ ...form, totalFee: Number(e.target.value) })} required />
            <Input label="Due Date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRecordModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Create Fee Record'}</Button>
          </div>
        </form>
      </Modal>

      {/* Record Verified Payment */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title="Record Verified Payment"
        subtitle={payTarget ? `${payTarget.rollNumber} · ${payTarget.studentName} — Pending due: ${formatCurrency(payTarget.pendingAmount)}` : ''}
        size="md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Amount (INR)"
              type="number"
              min="1"
              max={String(payTarget?.pendingAmount || 0)}
              value={payForm.amount}
              onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
              required
            />
            <Select
              label="Payment Method"
              value={payForm.paymentMethod}
              onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value as PaymentMethod })}
            >
              <option value="UPI">UPI</option>
              <option value="NEFT/RTGS">NEFT/RTGS</option>
              <option value="Card">Card</option>
              <option value="Demand Draft">Demand Draft</option>
              <option value="Cash Receipt">Cash Receipt</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Verified Transaction Ref"
              placeholder="e.g. UTR/UPI26123456"
              value={payForm.transactionRef}
              onChange={(e) => setPayForm({ ...payForm, transactionRef: e.target.value })}
              required
            />
            <Input label="Payment Date" type="date" value={payForm.paidAt} onChange={(e) => setPayForm({ ...payForm, paidAt: e.target.value })} required />
          </div>
          <Textarea label="Verification Notes" placeholder="Bank statement or receipt confirmation notes..." value={payForm.notes} onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })} rows={2} />
          <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#DDF5EC] border border-[#BFE8D9] cursor-pointer">
            <input
              type="checkbox"
              checked={payForm.verified}
              onChange={(e) => setPayForm({ ...payForm, verified: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-[#078765]"
              required
            />
            <span className="text-xs text-[#073B35] leading-snug">
              I confirm this payment has been independently verified against bank/receipt records and authorize issuing an immutable receipt.
            </span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setPayTarget(null)}>Cancel</Button>
            <Button type="submit" variant="accent" loading={paying} disabled={!payForm.verified}>
              <ShieldCheck className="h-4 w-4" /> Verify &amp; Credit Payment
            </Button>
          </div>
        </form>
      </Modal>

      {/* Immutable Payment History */}
      <Modal
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title={`Payment History — ${historyTarget?.rollNumber || ''}`}
        subtitle={historyTarget ? `${historyTarget.studentName} · Immutable verified transaction ledger` : ''}
      >
        {historyLoading ? (
          <LoadingState label="Loading transactions..." />
        ) : historyRows.length === 0 ? (
          <EmptyState title="No verified payments yet" description="This account has no verified transaction entries." />
        ) : (
          <div className="space-y-3">
            {historyRows.map((tx) => (
              <div key={tx.id} className="rounded-lg border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#073B35]">{tx.receiptNumber}</span>
                    <Badge variant="green">Verified</Badge>
                    <Badge variant="blue">{tx.paymentMethod}</Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">Ref: <span className="font-mono">{tx.transactionRef}</span></p>
                  <p className="text-[11px] text-slate-400 mt-0.5">By {tx.verifiedByName} on {formatDateTime(tx.paidAt)}</p>
                  {tx.notes && <p className="text-xs text-slate-500 mt-1">{tx.notes}</p>}
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-emerald-700">{formatCurrency(tx.amount)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};
