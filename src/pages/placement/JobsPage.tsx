import React, { useEffect, useState } from 'react';
import { Building2, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { Company, Department, JobNotification } from '../../types/models';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../lib/format';
import { Badge, Card, CardHeader, statusBadgeVariant } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorBanner, LoadingState } from '../../components/ui/StatCard';

const futureDate = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export const JobsPage: React.FC = () => {
  const toast = useToast();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [jobs, setJobs] = useState<JobNotification[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [tab, setTab] = useState<'jobs' | 'companies'>('jobs');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Company modal
  const [cmpModal, setCmpModal] = useState(false);
  const [editCmp, setEditCmp] = useState<Company | null>(null);
  const [cmpForm, setCmpForm] = useState({ name: '', industry: '', website: '', hrName: '', hrEmail: '', hrPhone: '', location: '', description: '' });

  // Job modal
  const [jobModal, setJobModal] = useState(false);
  const [editJob, setEditJob] = useState<JobNotification | null>(null);
  const [jobForm, setJobForm] = useState({
    companyId: '', jobRole: '', description: '', eligibilityCriteria: '',
    minCgpa: 7.0, maxBacklogs: 0, eligibleDepartments: ['dept_cse', 'dept_ece'],
    requiredSkills: '', salaryPackage: '', jobLocation: '',
    applicationDeadline: futureDate(14), expiryDate: futureDate(16), status: 'Published' as JobNotification['status'],
  });

  const [saving, setSaving] = useState(false);
  const [deleteInfo, setDeleteInfo] = useState<{ type: 'job' | 'company'; id: string; label: string } | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [cmps, jbs, depts] = await Promise.all([
        dataService.getCompanies(),
        dataService.getJobNotifications(),
        dataService.getDepartments(),
      ]);
      setCompanies(cmps);
      setJobs(jbs);
      setDepartments(depts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load companies and job drives.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openAddCompany = () => {
    setEditCmp(null);
    setCmpForm({ name: '', industry: '', website: '', hrName: '', hrEmail: '', hrPhone: '', location: '', description: '' });
    setCmpModal(true);
  };

  const openEditCompany = (c: Company) => {
    setEditCmp(c);
    setCmpForm({
      name: c.name, industry: c.industry, website: c.website, hrName: c.hrName,
      hrEmail: c.hrEmail, hrPhone: c.hrPhone, location: c.location, description: c.description,
    });
    setCmpModal(true);
  };

  const openAddJob = () => {
    if (companies.length === 0) {
      toast.error('Please add a company first.');
      setTab('companies');
      return;
    }
    setEditJob(null);
    setJobForm({
      companyId: companies[0].id, jobRole: '', description: '', eligibilityCriteria: 'CGPA >= 7.0, zero backlogs',
      minCgpa: 7.0, maxBacklogs: 0, eligibleDepartments: departments.map((d) => d.id),
      requiredSkills: '', salaryPackage: '', jobLocation: '',
      applicationDeadline: futureDate(14), expiryDate: futureDate(16), status: 'Published',
    });
    setJobModal(true);
  };

  const openEditJob = (j: JobNotification) => {
    setEditJob(j);
    setJobForm({
      companyId: j.companyId, jobRole: j.jobRole, description: j.description,
      eligibilityCriteria: j.eligibilityCriteria, minCgpa: j.minCgpa, maxBacklogs: j.maxBacklogs,
      eligibleDepartments: j.eligibleDepartments, requiredSkills: j.requiredSkills,
      salaryPackage: j.salaryPackage, jobLocation: j.jobLocation,
      applicationDeadline: j.applicationDeadline, expiryDate: j.expiryDate, status: j.status,
    });
    setJobModal(true);
  };

  const saveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editCmp) {
        await dataService.updateCompany(editCmp.id, cmpForm);
        toast.success(`Updated ${cmpForm.name}.`);
      } else {
        await dataService.createCompany(cmpForm);
        toast.success(`Added company ${cmpForm.name}.`);
      }
      setCmpModal(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save company.');
    } finally {
      setSaving(false);
    }
  };

  const saveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editJob) {
        await dataService.updateJobNotification(editJob.id, jobForm);
        toast.success(`Updated ${jobForm.jobRole}.`);
      } else {
        const companyName = companies.find((c) => c.id === jobForm.companyId)?.name || '';
        await dataService.createJobNotification({ ...jobForm, companyName });
        toast.success(`Created job opportunity: ${companyName} - ${jobForm.jobRole}.`);
      }
      setJobModal(false);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save job drive.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteInfo) return;
    try {
      if (deleteInfo.type === 'job') await dataService.deleteJobNotification(deleteInfo.id);
      else await dataService.deleteCompany(deleteInfo.id);
      toast.success(`Deleted ${deleteInfo.label}.`);
      setDeleteInfo(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const toggleDept = (id: string) => {
    setJobForm((prev) => ({
      ...prev,
      eligibleDepartments: prev.eligibleDepartments.includes(id)
        ? prev.eligibleDepartments.filter((d) => d !== id)
        : [...prev.eligibleDepartments, id],
    }));
  };

  if (loading) return <LoadingState label="Loading companies and drives..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-slate-200/70 p-1">
          <button onClick={() => setTab('jobs')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${tab === 'jobs' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
            Job Drives ({jobs.length})
          </button>
          <button onClick={() => setTab('companies')} className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${tab === 'companies' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}>
            Companies ({companies.length})
          </button>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={openAddCompany}>
            <Building2 className="h-3.5 w-3.5" /> Add Company
          </Button>
          <Button size="sm" onClick={openAddJob}>
            <Plus className="h-3.5 w-3.5" /> Add Job Drive
          </Button>
        </div>
      </div>

      {tab === 'jobs' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {jobs.length === 0 ? (
            <Card className="col-span-full"><EmptyState title="No job drives yet" description="Add a company and post your first campus job drive." /></Card>
          ) : (
            jobs.map((j) => (
              <Card key={j.id} className="p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#078765] uppercase tracking-wide">{j.companyName}</span>
                        <Badge variant={statusBadgeVariant(j.status)}>{j.status}</Badge>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-1">{j.jobRole}</h3>
                    </div>
                    <Badge variant="navy">{j.salaryPackage}</Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{j.description}</p>
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <p><strong className="text-slate-800">Eligibility:</strong> {j.eligibilityCriteria} (Min CGPA {j.minCgpa}, Max Backlogs {j.maxBacklogs})</p>
                    <p><strong className="text-slate-800">Skills:</strong> {j.requiredSkills}</p>
                    <p className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-400" /> {j.jobLocation} · Deadline: <strong>{formatDate(j.applicationDeadline)}</strong></p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <Button size="sm" variant="secondary" onClick={() => openEditJob(j)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleteInfo({ type: 'job', id: j.id, label: `${j.companyName} - ${j.jobRole}` })}>
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      ) : (
        <Card>
          <CardHeader title="Recruiting Companies" subtitle="Partner organizations registered with the Placement Cell" />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3">Company</th>
                  <th className="px-5 py-3">Industry</th>
                  <th className="px-5 py-3">HR Contact</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {companies.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{c.name}</p>
                      {c.website && <a href={c.website} target="_blank" rel="noreferrer" className="text-xs text-[#078765] hover:underline">{c.website}</a>}
                    </td>
                    <td className="px-5 py-3"><Badge variant="blue">{c.industry}</Badge></td>
                    <td className="px-5 py-3 text-xs">
                      <p className="font-medium text-slate-800">{c.hrName}</p>
                      <p className="text-slate-500">{c.hrEmail} · {c.hrPhone}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">{c.location}</td>
                    <td className="px-5 py-3 text-right">
                      <button onClick={() => openEditCompany(c)} className="p-1.5 rounded-lg text-[#78847F] hover:bg-[#DDF5EC] hover:text-[#078765] transition-colors cursor-pointer"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDeleteInfo({ type: 'company', id: c.id, label: c.name })} className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Company Modal */}
      <Modal open={cmpModal} onClose={() => setCmpModal(false)} title={editCmp ? `Edit ${editCmp.name}` : 'Add Recruiting Company'}>
        <form onSubmit={saveCompany} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Company Name" value={cmpForm.name} onChange={(e) => setCmpForm({ ...cmpForm, name: e.target.value })} required />
            <Input label="Industry" placeholder="e.g. FinTech, IT Services" value={cmpForm.industry} onChange={(e) => setCmpForm({ ...cmpForm, industry: e.target.value })} required />
            <Input label="Location" value={cmpForm.location} onChange={(e) => setCmpForm({ ...cmpForm, location: e.target.value })} required />
            <Input label="Website" placeholder="https://..." value={cmpForm.website} onChange={(e) => setCmpForm({ ...cmpForm, website: e.target.value })} />
            <Input label="HR Name" value={cmpForm.hrName} onChange={(e) => setCmpForm({ ...cmpForm, hrName: e.target.value })} required />
            <Input label="HR Email" type="email" value={cmpForm.hrEmail} onChange={(e) => setCmpForm({ ...cmpForm, hrEmail: e.target.value })} required />
            <Input label="HR Phone" value={cmpForm.hrPhone} onChange={(e) => setCmpForm({ ...cmpForm, hrPhone: e.target.value })} required />
          </div>
          <Textarea label="Description" value={cmpForm.description} onChange={(e) => setCmpForm({ ...cmpForm, description: e.target.value })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCmpModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editCmp ? 'Save Changes' : 'Add Company'}</Button>
          </div>
        </form>
      </Modal>

      {/* Job Drive Modal */}
      <Modal open={jobModal} onClose={() => setJobModal(false)} title={editJob ? `Edit Job: ${editJob.jobRole}` : 'Create Job Opportunity'}>
        <form onSubmit={saveJob} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select label="Company" value={jobForm.companyId} disabled={Boolean(editJob)} onChange={(e) => setJobForm({ ...jobForm, companyId: e.target.value })} required>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Input label="Job Role" placeholder="Software Engineer" value={jobForm.jobRole} onChange={(e) => setJobForm({ ...jobForm, jobRole: e.target.value })} required />
            <Input label="Salary Package" placeholder="₹12 LPA" value={jobForm.salaryPackage} onChange={(e) => setJobForm({ ...jobForm, salaryPackage: e.target.value })} required />
            <Input label="Job Location" placeholder="Bengaluru / Hybrid" value={jobForm.jobLocation} onChange={(e) => setJobForm({ ...jobForm, jobLocation: e.target.value })} required />
            <Input label="Minimum CGPA" type="number" step="0.1" min="0" max="10" value={String(jobForm.minCgpa)} onChange={(e) => setJobForm({ ...jobForm, minCgpa: Number(e.target.value) })} required />
            <Input label="Max Backlogs" type="number" min="0" value={String(jobForm.maxBacklogs)} onChange={(e) => setJobForm({ ...jobForm, maxBacklogs: Number(e.target.value) })} required />
            <Input label="Application Deadline" type="date" value={jobForm.applicationDeadline} onChange={(e) => setJobForm({ ...jobForm, applicationDeadline: e.target.value })} required />
            <Select label="Status" value={jobForm.status} onChange={(e) => setJobForm({ ...jobForm, status: e.target.value as JobNotification['status'] })}>
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
              <option value="Closed">Closed</option>
            </Select>
          </div>
          <Input label="Eligibility Criteria Summary" value={jobForm.eligibilityCriteria} onChange={(e) => setJobForm({ ...jobForm, eligibilityCriteria: e.target.value })} required />
          <Input label="Required Skills" placeholder="React, Node.js, SQL" value={jobForm.requiredSkills} onChange={(e) => setJobForm({ ...jobForm, requiredSkills: e.target.value })} required />
          <div>
            <p className="text-xs font-medium text-slate-700 mb-1.5">Eligible Departments</p>
            <div className="flex flex-wrap gap-2">
              {departments.map((d) => (
                <label key={d.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium cursor-pointer">
                  <input type="checkbox" checked={jobForm.eligibleDepartments.includes(d.id)} onChange={() => toggleDept(d.id)} className="accent-[#078765]" />
                  {d.code} — {d.name}
                </label>
              ))}
            </div>
          </div>
          <Textarea label="Job Description" value={jobForm.description} onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })} required />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setJobModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editJob ? 'Save Changes' : 'Publish Job Drive'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteInfo)}
        onClose={() => setDeleteInfo(null)}
        onConfirm={handleDelete}
        title={`Delete ${deleteInfo?.type === 'job' ? 'Job Drive' : 'Company'}`}
        message={`Are you sure you want to delete ${deleteInfo?.label}?`}
      />
    </div>
  );
};
