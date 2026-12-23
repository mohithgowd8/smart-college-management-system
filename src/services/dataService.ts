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
  PaymentMethod,
  PlacementAnalytics,
  StaffAttendance,
  Student,
  StudentAttendance,
  Subject,
  SyllabusReport,
  UserProfile,
} from '../types/models';
import { ACTIVE_PROVIDER } from '../lib/firebase';
import { apiRepository } from './apiRepository';
import { browserRepository } from './browserRepository';
import { firebaseRepository } from './firebaseRepository';

export interface LoginResult {
  user: UserProfile;
  token?: string;
}

export interface ForgotPasswordResult {
  ok: boolean;
  message: string;
  devResetToken?: string;
}

export interface DataRepository {
  provider: 'api' | 'firebase' | 'browser';
  // Auth
  login(email: string, password: string): Promise<LoginResult>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<UserProfile | null>;
  forgotPassword(email: string): Promise<ForgotPasswordResult>;
  resetPassword(token: string, newPassword: string): Promise<{ ok: boolean; message: string }>;

  // Core
  getDepartments(): Promise<Department[]>;
  getAuditLogs(limit?: number): Promise<AuditLog[]>;

  // Faculty
  getFaculty(): Promise<Faculty[]>;
  createFaculty(input: Partial<Faculty>): Promise<Faculty>;
  updateFaculty(id: string, input: Partial<Faculty>): Promise<Faculty>;
  deleteFaculty(id: string): Promise<void>;

  // Students
  getStudents(filters?: { departmentId?: string; semester?: number }): Promise<Student[]>;
  createStudent(input: Partial<Student>): Promise<Student>;
  updateStudent(id: string, input: Partial<Student>): Promise<Student>;
  deleteStudent(id: string): Promise<void>;

  // Attendance
  getStaffAttendance(filters?: { date?: string; month?: string }): Promise<StaffAttendance[]>;
  markStaffAttendanceBulk(
    date: string,
    records: Array<{ facultyId: string; status: 'Present' | 'Absent' | 'Leave'; remarks?: string }>,
  ): Promise<{ ok: boolean; count: number; date: string }>;

  getStudentAttendance(filters?: {
    subjectId?: string;
    date?: string;
    month?: string;
    status?: string;
  }): Promise<StudentAttendance[]>;
  markStudentAttendanceBulk(
    subjectId: string,
    date: string,
    records: Array<{ studentId: string; status: 'Present' | 'Absent' }>,
  ): Promise<{ ok: boolean; count: number; date: string }>;

  // Subjects & Syllabus
  getSubjects(): Promise<Subject[]>;
  createSubject(input: Partial<Subject>): Promise<Subject>;
  updateSyllabusProgress(
    subjectId: string,
    input: { totalUnits?: number; completedUnits: number; syllabusNotes?: string; topicSummary?: string; reportDate?: string },
  ): Promise<Subject>;
  getSyllabusReports(): Promise<SyllabusReport[]>;

  // Fees
  getFeeRecords(filters?: { departmentId?: string; paymentStatus?: string }): Promise<FeeRecord[]>;
  createFeeRecord(input: { studentId: string; academicYear: string; semester: number; totalFee: number; dueDate: string }): Promise<FeeRecord>;
  updateFeeRecord(id: string, input: { totalFee?: number; dueDate?: string }): Promise<FeeRecord>;
  getFeeTransactions(feeRecordId?: string): Promise<FeeTransaction[]>;
  recordVerifiedPayment(
    feeRecordId: string,
    input: {
      amount: number;
      paymentMethod: PaymentMethod;
      transactionRef: string;
      verified: boolean;
      notes?: string;
      paidAt?: string;
    },
  ): Promise<{ transaction: FeeTransaction; feeRecord: FeeRecord }>;

  // Placement
  getCompanies(): Promise<Company[]>;
  createCompany(input: Partial<Company>): Promise<Company>;
  updateCompany(id: string, input: Partial<Company>): Promise<Company>;
  deleteCompany(id: string): Promise<void>;

  getJobNotifications(): Promise<JobNotification[]>;
  createJobNotification(input: Partial<JobNotification>): Promise<JobNotification>;
  updateJobNotification(id: string, input: Partial<JobNotification>): Promise<JobNotification>;
  deleteJobNotification(id: string): Promise<void>;

  getJobApplications(filters?: { notificationId?: string; status?: string }): Promise<JobApplication[]>;
  registerStudentForJob(input: { notificationId: string; studentId: string; remarks?: string }): Promise<JobApplication>;
  updateApplicationStatus(id: string, status: ApplicationStatus, remarks?: string): Promise<JobApplication>;
  deleteJobApplication(id: string): Promise<void>;

  // Announcements
  getAnnouncements(): Promise<Announcement[]>;
  createAnnouncement(input: Partial<Announcement>): Promise<Announcement>;
  updateAnnouncement(id: string, input: Partial<Announcement>): Promise<Announcement>;
  deleteAnnouncement(id: string): Promise<void>;

  // Analytics
  getHodAnalytics(): Promise<HodAnalytics>;
  getFacultyAnalytics(): Promise<FacultyAnalytics>;
  getAoAnalytics(): Promise<AoAnalytics>;
  getPlacementAnalytics(): Promise<PlacementAnalytics>;
}

export const dataService: DataRepository =
  ACTIVE_PROVIDER === 'firebase'
    ? firebaseRepository
    : ACTIVE_PROVIDER === 'browser'
      ? browserRepository
      : apiRepository;
