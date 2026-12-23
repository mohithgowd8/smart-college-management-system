import React, { useEffect, useState } from 'react';
import { Download, Receipt, Wallet } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { FeeRecord, FeeTransaction } from '../../types/models';
import { exportToCsv } from '../../lib/csv';
import { formatCurrency, formatDate, formatDateTime } from '../../lib/format';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { ErrorBanner, LoadingState, StatCard } from '../../components/ui/StatCard';

export const FeeReports: React.FC = () => {
  const [records, setRecords] = useState<FeeRecord[]>([]);
  const [transactions, setTransactions] = useState<FeeTransaction[]>([]);
  const [tab, setTab] = useState<'students' | 'ledger'>('students');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [recs, txs] = await Promise.all([
        dataService.getFeeRecords(),
        dataService.getFeeTransactions(),
      ]);
      setRecords(recs);
      setTransactions(txs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load fee reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const totalFees = records.reduce((s, r) => s + r.totalFee, 0);
  const totalCollected = records.reduce((s, r) => s + r.paidAmount, 0);
  const totalPending = records.reduce((s, r) => s + r.pendingAmount, 0);

  const studentCols: ColumnDef<FeeRecord>[] = [
    { key: 'rollNumber', label: 'Roll No', sortable: true, render: (r) => <span className="font-mono text-xs font-semibold text-[#073B35]">{r.rollNumber}</span> },
    { key: 'studentName', label: 'Student', sortable: true, render: (r) => <span className="font-medium text-slate-900">{r.studentName}</span> },
    { key: 'departmentCode', label: 'Dept', sortable: true, render: (r) => <Badge variant="navy">{r.departmentCode || r.departmentId}</Badge> },
    { key: 'academicYear', label: 'Year / Sem', render: (r) => <span className="text-xs text-slate-600">{r.academicYear} · S{r.semester}</span> },
    { key: 'totalFee', label: 'Total Fee', sortable: true, render: (r) => formatCurrency(r.totalFee) },
    { key: 'paidAmount', label: 'Paid', sortable: true, render: (r) => <span className="text-emerald-700 font-semibold">{formatCurrency(r.paidAmount)}</span> },
    { key: 'pendingAmount', label: 'Pending', sortable: true, render: (r) => <span className="text-rose-600 font-semibold">{formatCurrency(r.pendingAmount)}</span> },
    { key: 'paymentStatus', label: 'Status', sortable: true, render: (r) => <Badge variant={statusBadgeVariant(r.paymentStatus)}>{r.paymentStatus}</Badge> },
  ];

  const ledgerCols: ColumnDef<FeeTransaction>[] = [
    { key: 'receiptNumber', label: 'Receipt #', sortable: true, render: (r) => <span className="font-mono text-xs font-semibold text-[#073B35]">{r.receiptNumber}</span> },
    { key: 'rollNumber', label: 'Student', sortable: true, render: (r) => <div><p className="font-medium text-slate-900">{r.studentName}</p><p className="font-mono text-[11px] text-slate-500">{r.rollNumber}</p></div> },
    { key: 'amount', label: 'Amount', sortable: true, render: (r) => <span className="font-bold text-emerald-700">{formatCurrency(r.amount)}</span> },
    { key: 'paymentMethod', label: 'Method', sortable: true, render: (r) => <Badge variant="blue">{r.paymentMethod}</Badge> },
    { key: 'transactionRef', label: 'Reference', render: (r) => <span className="font-mono text-xs text-slate-600">{r.transactionRef}</span> },
    { key: 'verifiedByName', label: 'Verified By', render: (r) => <span className="text-xs text-slate-600">{r.verifiedByName}</span> },
    { key: 'paidAt', label: 'Date & Time', sortable: true, render: (r) => <span className="text-xs text-slate-500">{formatDateTime(r.paidAt)}</span> },
  ];

  if (loading) return <LoadingState label="Generating fee reports..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Fees" value={formatCurrency(totalFees)} helper={`${records.length} student accounts`} icon={Wallet} tone="navy" />
        <StatCard label="Total Collections" value={formatCurrency(totalCollected)} helper={`${transactions.length} verified receipts`} icon={Receipt} tone="green" />
        <StatCard label="Total Pending Dues" value={formatCurrency(totalPending)} helper="Outstanding balance" icon={Wallet} tone="red" />
      </div>

      <Card>
        <CardHeader
          title={tab === 'students' ? 'Student-wise Fee Report' : 'Verified Payment Transaction Ledger'}
          subtitle="Calculated strictly from live database records"
          actions={
            <>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                <button
                  onClick={() => setTab('students')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${tab === 'students' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                >
                  Student Report
                </button>
                <button
                  onClick={() => setTab('ledger')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${tab === 'ledger' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                >
                  Payment Ledger
                </button>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (tab === 'students') {
                    exportToCsv('student-fee-report', [
                      { key: 'rollNumber', label: 'Roll Number' },
                      { key: 'studentName', label: 'Student Name' },
                      { key: 'departmentCode', label: 'Department' },
                      { key: 'academicYear', label: 'Academic Year' },
                      { key: 'semester', label: 'Semester' },
                      { key: 'totalFee', label: 'Total Fee' },
                      { key: 'paidAmount', label: 'Paid Amount' },
                      { key: 'pendingAmount', label: 'Pending Amount' },
                      { key: 'dueDate', label: 'Due Date', format: (r) => formatDate(String(r.dueDate)) },
                      { key: 'paymentStatus', label: 'Payment Status' },
                    ], records as unknown as Record<string, unknown>[]);
                  } else {
                    exportToCsv('verified-payment-ledger', [
                      { key: 'receiptNumber', label: 'Receipt Number' },
                      { key: 'rollNumber', label: 'Roll Number' },
                      { key: 'studentName', label: 'Student Name' },
                      { key: 'amount', label: 'Amount' },
                      { key: 'paymentMethod', label: 'Method' },
                      { key: 'transactionRef', label: 'Transaction Reference' },
                      { key: 'verifiedByName', label: 'Verified By' },
                      { key: 'paidAt', label: 'Paid At' },
                    ], transactions as unknown as Record<string, unknown>[]);
                  }
                }}
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </Button>
            </>
          }
        />

        {tab === 'students' ? (
          <DataTable rows={records} columns={studentCols} searchPlaceholder="Search roll no or student..." searchKeys={[(r) => r.rollNumber, (r) => r.studentName]} />
        ) : (
          <DataTable rows={transactions} columns={ledgerCols} searchPlaceholder="Search receipt, ref, student..." searchKeys={[(r) => r.receiptNumber, (r) => r.transactionRef, (r) => r.rollNumber, (r) => r.studentName]} />
        )}
      </Card>
    </div>
  );
};
