import type {
  Announcement,
  AoAnalytics,
  ApplicationStatus,
  AuditLog,
  Company,
  Department,
  Faculty,
  FacultyAnalytics,
  FeeRecord,
  FeeTransaction,
  HodAnalytics,
  JobApplication,
  JobNotification,
  PlacementAnalytics,
  StaffAttendance,
  Student,
  StudentAttendance,
  Subject,
  SyllabusReport,
  UserProfile,
} from '../types/models';
import type { DataRepository } from './dataService';

const TOKEN_STORAGE_KEY = 'sicms_session_token';
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!res.ok) {
    const errMsg =
      (data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed with status ${res.status}`);
    if (res.status === 401 && path !== '/auth/login') {
      setToken(null);
    }
    throw new ApiError(errMsg, res.status);
  }
  return data as T;
}

function toQuery(params?: Record<string, string | number | undefined>): string {
  if (!params) return '';
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') sp.set(k, String(v));
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const apiRepository: DataRepository = {
  provider: 'api',

  async login(email, password) {
    const res = await request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(res.token);
    return { user: res.user, token: res.token };
  },

  async logout() {
    try {
      if (getToken()) {
        await request('/auth/logout', { method: 'POST' });
      }
    } finally {
      setToken(null);
    }
  },

  async getCurrentUser() {
    if (!getToken()) return null;
    try {
      const res = await request<{ user: UserProfile }>('/auth/me');
      return res.user;
    } catch {
      setToken(null);
      return null;
    }
  },

  forgotPassword(email) {
    return request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(token, newPassword) {
    return request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  },

  getDepartments: () => request<Department[]>('/departments'),
  getAuditLogs: (limit = 30) => request<AuditLog[]>(`/audit-logs${toQuery({ limit })}`),

  getFaculty: () => request<Faculty[]>('/faculty'),
  createFaculty: (input) => request<Faculty>('/faculty', { method: 'POST', body: JSON.stringify(input) }),
  updateFaculty: (id, input) => request<Faculty>(`/faculty/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteFaculty: async (id) => {
    await request(`/faculty/${id}`, { method: 'DELETE' });
  },

  getStudents: (filters) => request<Student[]>(`/students${toQuery(filters)}`),
  createStudent: (input) => request<Student>('/students', { method: 'POST', body: JSON.stringify(input) }),
  updateStudent: (id, input) => request<Student>(`/students/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteStudent: async (id) => {
    await request(`/students/${id}`, { method: 'DELETE' });
  },

  getStaffAttendance: (filters) => request<StaffAttendance[]>(`/staff-attendance${toQuery(filters)}`),
  markStaffAttendanceBulk: (date, records) =>
    request('/staff-attendance/bulk', { method: 'POST', body: JSON.stringify({ date, records }) }),

  getStudentAttendance: (filters) => request<StudentAttendance[]>(`/student-attendance${toQuery(filters)}`),
  markStudentAttendanceBulk: (subjectId, date, records) =>
    request('/student-attendance/bulk', { method: 'POST', body: JSON.stringify({ subjectId, date, records }) }),

  getSubjects: () => request<Subject[]>('/subjects'),
  createSubject: (input) => request<Subject>('/subjects', { method: 'POST', body: JSON.stringify(input) }),
  updateSyllabusProgress: (subjectId, input) =>
    request<Subject>(`/subjects/${subjectId}/syllabus`, { method: 'PATCH', body: JSON.stringify(input) }),
  getSyllabusReports: () => request<SyllabusReport[]>('/syllabus-reports'),

  getFeeRecords: (filters) => request<FeeRecord[]>(`/fee-records${toQuery(filters)}`),
  createFeeRecord: (input) => request<FeeRecord>('/fee-records', { method: 'POST', body: JSON.stringify(input) }),
  updateFeeRecord: (id, input) => request<FeeRecord>(`/fee-records/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  getFeeTransactions: (feeRecordId) => request<FeeTransaction[]>(`/fee-transactions${toQuery({ feeRecordId })}`),
  recordVerifiedPayment: (feeRecordId, input) =>
    request<{ transaction: FeeTransaction; feeRecord: FeeRecord }>(`/fee-records/${feeRecordId}/payments`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  getCompanies: () => request<Company[]>('/companies'),
  createCompany: (input) => request<Company>('/companies', { method: 'POST', body: JSON.stringify(input) }),
  updateCompany: (id, input) => request<Company>(`/companies/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteCompany: async (id) => {
    await request(`/companies/${id}`, { method: 'DELETE' });
  },

  getJobNotifications: () => request<JobNotification[]>('/job-notifications'),
  createJobNotification: (input) => request<JobNotification>('/job-notifications', { method: 'POST', body: JSON.stringify(input) }),
  updateJobNotification: (id, input) => request<JobNotification>(`/job-notifications/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteJobNotification: async (id) => {
    await request(`/job-notifications/${id}`, { method: 'DELETE' });
  },

  getJobApplications: (filters) => request<JobApplication[]>(`/job-applications${toQuery(filters)}`),
  registerStudentForJob: (input) => request<JobApplication>('/job-applications', { method: 'POST', body: JSON.stringify(input) }),
  updateApplicationStatus: (id, status: ApplicationStatus, remarks) =>
    request<JobApplication>(`/job-applications/${id}`, { method: 'PATCH', body: JSON.stringify({ status, remarks }) }),
  deleteJobApplication: async (id) => {
    await request(`/job-applications/${id}`, { method: 'DELETE' });
  },

  getAnnouncements: () => request<Announcement[]>('/announcements'),
  createAnnouncement: (input) => request<Announcement>('/announcements', { method: 'POST', body: JSON.stringify(input) }),
  updateAnnouncement: (id, input) => request<Announcement>(`/announcements/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteAnnouncement: async (id) => {
    await request(`/announcements/${id}`, { method: 'DELETE' });
  },

  getHodAnalytics: () => request<HodAnalytics>('/analytics/hod'),
  getFacultyAnalytics: () => request<FacultyAnalytics>('/analytics/faculty'),
  getAoAnalytics: () => request<AoAnalytics>('/analytics/ao'),
  getPlacementAnalytics: () => request<PlacementAnalytics>('/analytics/placement'),
};
