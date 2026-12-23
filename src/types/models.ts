export type UserRole = 'hod' | 'faculty' | 'ao' | 'placement';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  departmentId: string | null;
  title: string;
  phone: string;
  avatarInitials: string;
  isActive: boolean;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  hodName: string;
  createdAt: string;
  updatedAt: string;
}

export interface Faculty {
  id: string;
  staffId: string;
  userId: string | null;
  name: string;
  departmentId: string;
  designation: string;
  email: string;
  phone: string;
  employmentType: 'Permanent' | 'Contract' | 'Visiting';
  joiningDate: string;
  qualification: string;
  specialization: string;
  status: 'Active' | 'On Leave' | 'Inactive';
  createdAt: string;
  updatedAt: string;
}

export interface Student {
  id: string;
  rollNumber: string;
  name: string;
  departmentId: string;
  branch: string;
  academicYear: string;
  year: number;
  semester: number;
  section: string;
  email: string;
  phone: string;
  guardianPhone: string;
  cgpa: number;
  backlogs: number;
  skills: string;
  status: 'Active' | 'Detained' | 'Graduated';
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  semester: number;
  credits: number;
  facultyId: string | null;
  facultyUserId: string | null;
  facultyName?: string | null;
  totalUnits: number;
  completedUnits: number;
  pendingUnits: number;
  completionPercentage: number;
  syllabusNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface StaffAttendance {
  id: string;
  facultyId: string;
  facultyUserId: string | null;
  facultyName?: string;
  staffId?: string;
  designation?: string;
  departmentId: string;
  date: string;
  status: 'Present' | 'Absent' | 'Leave';
  remarks: string;
  markedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentAttendance {
  id: string;
  studentId: string;
  rollNumber?: string;
  studentName?: string;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  departmentId: string;
  semester: number;
  section: string;
  date: string;
  status: 'Present' | 'Absent';
  markedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyllabusReport {
  id: string;
  subjectId: string;
  subjectCode?: string;
  subjectName?: string;
  semester?: number;
  departmentId: string;
  facultyId: string | null;
  facultyUserId: string | null;
  submittedByName?: string;
  totalUnits: number;
  completedUnits: number;
  pendingUnits: number;
  completionPercentage: number;
  topicSummary: string;
  reportDate: string;
  submittedBy: string;
  createdAt: string;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  rollNumber: string;
  studentName: string;
  departmentId: string;
  departmentCode?: string;
  academicYear: string;
  semester: number;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid';
  lastVerifiedTransactionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod = 'UPI' | 'NEFT/RTGS' | 'Card' | 'Demand Draft' | 'Cash Receipt';

export interface FeeTransaction {
  id: string;
  feeRecordId: string;
  studentId: string;
  rollNumber?: string;
  studentName?: string;
  departmentId: string;
  departmentCode?: string;
  academicYear?: string;
  semester?: number;
  amount: number;
  paymentMethod: PaymentMethod;
  transactionRef: string;
  receiptNumber: string;
  verified: boolean;
  verifiedBy: string;
  verifiedByName: string;
  notes: string;
  paidAt: string;
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  website: string;
  hrName: string;
  hrEmail: string;
  hrPhone: string;
  location: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobNotification {
  id: string;
  companyId: string;
  companyName: string;
  jobRole: string;
  description: string;
  eligibilityCriteria: string;
  minCgpa: number;
  maxBacklogs: number;
  eligibleDepartments: string[];
  requiredSkills: string;
  salaryPackage: string;
  jobLocation: string;
  applicationDeadline: string;
  expiryDate: string;
  status: 'Draft' | 'Published' | 'Closed';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type ApplicationStatus = 'Registered' | 'Shortlisted' | 'Selected' | 'Rejected';

export interface JobApplication {
  id: string;
  notificationId: string;
  companyId: string;
  companyName: string;
  jobRole: string;
  studentId: string;
  rollNumber: string;
  studentName: string;
  departmentId: string;
  departmentCode?: string;
  cgpa: number;
  status: ApplicationStatus;
  remarks: string;
  appliedAt: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  category: 'Placement' | 'Academic' | 'Fee' | 'Urgent' | 'General';
  priority: 'Normal' | 'High' | 'Critical';
  targetRoles: UserRole[];
  expiryDate: string;
  published: boolean;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
}

export interface HodAnalytics {
  totalStudents: number;
  totalFaculty: number;
  staffAttendancePct: number;
  studentAttendancePct: number;
  avgSyllabusCompletion: number;
  placementSelected: number;
  subjectPerformance: Array<{
    code: string;
    name: string;
    syllabusCompletion: number;
    attendancePct: number;
  }>;
  dailyStudentTrend: Array<{
    date: string;
    percentage: number;
    present: number;
    absent: number;
  }>;
  recentAbsent: Array<{
    date: string;
    rollNumber: string;
    studentName: string;
    subjectCode: string;
  }>;
}

export interface FacultyAnalytics {
  assignedSubjectsCount: number;
  avgSyllabusCompletion: number;
  myAttendancePct: number;
  myTotalDays: number;
  myPresentDays: number;
  myLeaves: number;
  departmentStudents: number;
  subjects: Subject[];
  recentReports: SyllabusReport[];
}

export interface AoAnalytics {
  totalFees: number;
  totalCollected: number;
  totalPending: number;
  totalRecords: number;
  paidCount: number;
  partialCount: number;
  unpaidCount: number;
  collectionRate: number;
  totalTransactions: number;
  deptBreakdown: Array<{
    department: string;
    totalFees: number;
    collected: number;
    pending: number;
  }>;
  methodBreakdown: Array<{
    paymentMethod: string;
    count: number;
    amount: number;
  }>;
}

export interface PlacementAnalytics {
  totalCompanies: number;
  totalJobs: number;
  activeJobs: number;
  totalRegistrations: number;
  shortlisted: number;
  selected: number;
  rejected: number;
  pendingReview: number;
  activeAnnouncements: number;
  byCompany: Array<{
    companyName: string;
    registered: number;
    shortlisted: number;
    selected: number;
  }>;
}
