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

const DB_KEY = 'sicms_browser_db_v1';
const SESSION_KEY = 'sicms_browser_session_v1';

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface ResetRecord {
  userId: string;
  token: string;
  expiresAt: string;
  used: boolean;
}

interface BrowserDb {
  departments: Department[];
  users: StoredUser[];
  faculty: Faculty[];
  students: Student[];
  subjects: Subject[];
  staffAttendance: StaffAttendance[];
  studentAttendance: StudentAttendance[];
  syllabusReports: SyllabusReport[];
  feeRecords: FeeRecord[];
  feeTransactions: FeeTransaction[];
  companies: Company[];
  jobNotifications: JobNotification[];
  jobApplications: JobApplication[];
  announcements: Announcement[];
  auditLogs: AuditLog[];
  passwordResets: ResetRecord[];
}

function nowIso() {
  return new Date().toISOString();
}

function makeId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function daysAhead(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

async function hashPass(password: string, salt = 'sicms_pages_v1'): Promise<string> {
  const enc = new TextEncoder().encode(`${salt}:${password}`);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return `${salt}:${Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

async function seedBrowserDb(): Promise<BrowserDb> {
  const now = nowIso();
  const pwHash = await hashPass('Campus@2026');

  const departments: Department[] = [
    { id: 'dept_cse', code: 'CSE', name: 'Computer Science & Engineering', hodName: 'Dr. Rajeshwar Rao', createdAt: now, updatedAt: now },
    { id: 'dept_ece', code: 'ECE', name: 'Electronics & Communication Engineering', hodName: 'Dr. Sunita Kulkarni', createdAt: now, updatedAt: now },
  ];

  const users: StoredUser[] = [
    { id: 'usr_hod_cse', email: 'hod.cse@sicms.edu', passwordHash: pwHash, name: 'Dr. Rajeshwar Rao', role: 'hod', departmentId: 'dept_cse', title: 'Head of Department - CSE', phone: '+91 98480 11001', avatarInitials: 'RR', isActive: true },
    { id: 'usr_fac_cse1', email: 'faculty.cse@sicms.edu', passwordHash: pwHash, name: 'Prof. Ananya Sharma', role: 'faculty', departmentId: 'dept_cse', title: 'Associate Professor - CSE', phone: '+91 98480 11002', avatarInitials: 'AS', isActive: true },
    { id: 'usr_ao', email: 'ao@sicms.edu', passwordHash: pwHash, name: 'Mr. Venkatesh Nair', role: 'ao', departmentId: null, title: 'Administrative Officer', phone: '+91 98480 11003', avatarInitials: 'VN', isActive: true },
    { id: 'usr_placement', email: 'placement@sicms.edu', passwordHash: pwHash, name: 'Ms. Priya Menon', role: 'placement', departmentId: null, title: 'Placement & Training Officer', phone: '+91 98480 11004', avatarInitials: 'PM', isActive: true },
    { id: 'usr_fac_cse2', email: 'karthik.v@sicms.edu', passwordHash: pwHash, name: 'Dr. Karthik Varma', role: 'faculty', departmentId: 'dept_cse', title: 'Assistant Professor - CSE', phone: '+91 98480 11005', avatarInitials: 'KV', isActive: true },
  ];

  const faculty: Faculty[] = [
    { id: 'fac_1', staffId: 'CSE-F001', userId: 'usr_hod_cse', name: 'Dr. Rajeshwar Rao', departmentId: 'dept_cse', designation: 'Professor & HOD', email: 'hod.cse@sicms.edu', phone: '+91 98480 11001', employmentType: 'Permanent', joiningDate: '2014-07-10', qualification: 'Ph.D. (CSE)', specialization: 'Distributed Systems', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'fac_2', staffId: 'CSE-F002', userId: 'usr_fac_cse1', name: 'Prof. Ananya Sharma', departmentId: 'dept_cse', designation: 'Associate Professor', email: 'faculty.cse@sicms.edu', phone: '+91 98480 11002', employmentType: 'Permanent', joiningDate: '2018-06-15', qualification: 'M.Tech (AI)', specialization: 'Machine Learning & DBMS', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'fac_3', staffId: 'CSE-F003', userId: 'usr_fac_cse2', name: 'Dr. Karthik Varma', departmentId: 'dept_cse', designation: 'Assistant Professor', email: 'karthik.v@sicms.edu', phone: '+91 98480 11005', employmentType: 'Permanent', joiningDate: '2020-01-20', qualification: 'Ph.D. (Security)', specialization: 'Computer Networks & Security', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'fac_4', staffId: 'CSE-F004', userId: null, name: 'Ms. Deepika Reddy', departmentId: 'dept_cse', designation: 'Assistant Professor', email: 'deepika.r@sicms.edu', phone: '+91 98480 11006', employmentType: 'Contract', joiningDate: '2023-08-01', qualification: 'M.Tech (SE)', specialization: 'Software Engineering', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'fac_5', staffId: 'CSE-F005', userId: null, name: 'Mr. Siddharth Joshi', departmentId: 'dept_cse', designation: 'Assistant Professor', email: 'siddharth.j@sicms.edu', phone: '+91 98480 11007', employmentType: 'Permanent', joiningDate: '2021-07-12', qualification: 'M.Tech (Systems)', specialization: 'Operating Systems', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'fac_6', staffId: 'ECE-F001', userId: null, name: 'Dr. Sunita Kulkarni', departmentId: 'dept_ece', designation: 'Professor & HOD', email: 'hod.ece@sicms.edu', phone: '+91 98480 22001', employmentType: 'Permanent', joiningDate: '2015-08-01', qualification: 'Ph.D. (VLSI)', specialization: 'VLSI Design', status: 'Active', createdAt: now, updatedAt: now },
  ];

  const students: Student[] = [
    { id: 'stu_1', rollNumber: '22CSE001', name: 'Aarav Mehta', departmentId: 'dept_cse', branch: 'CSE', academicYear: '2026-27', year: 4, semester: 7, section: 'A', email: 'aarav.m@student.sicms.edu', phone: '+91 90001 10001', guardianPhone: '+91 90002 10001', cgpa: 9.1, backlogs: 0, skills: 'React, TypeScript, Node.js, SQL', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_2', rollNumber: '22CSE002', name: 'Diya Iyer', departmentId: 'dept_cse', branch: 'CSE', academicYear: '2026-27', year: 4, semester: 7, section: 'A', email: 'diya.i@student.sicms.edu', phone: '+91 90001 10002', guardianPhone: '+91 90002 10002', cgpa: 8.85, backlogs: 0, skills: 'Python, Machine Learning, TensorFlow, SQL', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_3', rollNumber: '22CSE003', name: 'Rohan Kapoor', departmentId: 'dept_cse', branch: 'CSE', academicYear: '2026-27', year: 4, semester: 7, section: 'A', email: 'rohan.k@student.sicms.edu', phone: '+91 90001 10003', guardianPhone: '+91 90002 10003', cgpa: 7.9, backlogs: 0, skills: 'Java, Spring Boot, AWS, Docker', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_4', rollNumber: '22CSE004', name: 'Sneha Krishnan', departmentId: 'dept_cse', branch: 'CSE', academicYear: '2026-27', year: 4, semester: 7, section: 'A', email: 'sneha.k@student.sicms.edu', phone: '+91 90001 10004', guardianPhone: '+91 90002 10004', cgpa: 8.6, backlogs: 0, skills: 'C++, DSA, System Design, React', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_5', rollNumber: '22CSE005', name: 'Vikram Desai', departmentId: 'dept_cse', branch: 'CSE', academicYear: '2026-27', year: 4, semester: 7, section: 'A', email: 'vikram.d@student.sicms.edu', phone: '+91 90001 10005', guardianPhone: '+91 90002 10005', cgpa: 6.4, backlogs: 2, skills: 'HTML, CSS, JavaScript', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_6', rollNumber: '22CSE006', name: 'Neha Bansal', departmentId: 'dept_cse', branch: 'CSE', academicYear: '2026-27', year: 4, semester: 7, section: 'A', email: 'neha.b@student.sicms.edu', phone: '+91 90001 10006', guardianPhone: '+91 90002 10006', cgpa: 9.3, backlogs: 0, skills: 'Python, Data Engineering, Spark, GCP', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_7', rollNumber: '23CSE001', name: 'Arjun Nair', departmentId: 'dept_cse', branch: 'CSE', academicYear: '2026-27', year: 3, semester: 5, section: 'A', email: 'arjun.n@student.sicms.edu', phone: '+91 90001 10007', guardianPhone: '+91 90002 10007', cgpa: 8.2, backlogs: 0, skills: 'Java, Android, Firebase, Kotlin', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_8', rollNumber: '23CSE002', name: 'Meera Rao', departmentId: 'dept_cse', branch: 'CSE', academicYear: '2026-27', year: 3, semester: 5, section: 'A', email: 'meera.r@student.sicms.edu', phone: '+91 90001 10008', guardianPhone: '+91 90002 10008', cgpa: 7.5, backlogs: 0, skills: 'React, Tailwind, MongoDB', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_9', rollNumber: '22ECE001', name: 'Kiran Kumar', departmentId: 'dept_ece', branch: 'ECE', academicYear: '2026-27', year: 4, semester: 7, section: 'A', email: 'kiran.k@student.sicms.edu', phone: '+91 90001 20001', guardianPhone: '+91 90002 20001', cgpa: 8.4, backlogs: 0, skills: 'Embedded C, Verilog, IoT, Python', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_10', rollNumber: '22ECE002', name: 'Pooja Verma', departmentId: 'dept_ece', branch: 'ECE', academicYear: '2026-27', year: 4, semester: 7, section: 'A', email: 'pooja.v@student.sicms.edu', phone: '+91 90001 20002', guardianPhone: '+91 90002 20002', cgpa: 7.8, backlogs: 0, skills: 'MATLAB, Signal Processing, C++', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_11', rollNumber: '22ECE003', name: 'Harsh Gupta', departmentId: 'dept_ece', branch: 'ECE', academicYear: '2026-27', year: 4, semester: 7, section: 'A', email: 'harsh.g@student.sicms.edu', phone: '+91 90001 20003', guardianPhone: '+91 90002 20003', cgpa: 6.9, backlogs: 1, skills: 'PCB Design, Arduino, C', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'stu_12', rollNumber: '23ECE001', name: 'Ishita Roy', departmentId: 'dept_ece', branch: 'ECE', academicYear: '2026-27', year: 3, semester: 5, section: 'A', email: 'ishita.r@student.sicms.edu', phone: '+91 90001 20004', guardianPhone: '+91 90002 20004', cgpa: 8.75, backlogs: 0, skills: 'VHDL, Robotics, Python, Linux', status: 'Active', createdAt: now, updatedAt: now },
  ];

  const subjects: Subject[] = [
    { id: 'sub_1', code: 'CS701', name: 'Database Management Systems', departmentId: 'dept_cse', semester: 7, credits: 4, facultyId: 'fac_2', facultyUserId: 'usr_fac_cse1', facultyName: 'Prof. Ananya Sharma', totalUnits: 5, completedUnits: 4, pendingUnits: 1, completionPercentage: 80, syllabusNotes: 'Normalization, Indexing, Transactions covered. Recovery in progress.', createdAt: now, updatedAt: now },
    { id: 'sub_2', code: 'CS702', name: 'Machine Learning', departmentId: 'dept_cse', semester: 7, credits: 4, facultyId: 'fac_2', facultyUserId: 'usr_fac_cse1', facultyName: 'Prof. Ananya Sharma', totalUnits: 5, completedUnits: 3, pendingUnits: 2, completionPercentage: 60, syllabusNotes: 'Regression, Classification, SVM completed. Neural networks next.', createdAt: now, updatedAt: now },
    { id: 'sub_3', code: 'CS703', name: 'Computer Networks', departmentId: 'dept_cse', semester: 7, credits: 3, facultyId: 'fac_3', facultyUserId: 'usr_fac_cse2', facultyName: 'Dr. Karthik Varma', totalUnits: 5, completedUnits: 4, pendingUnits: 1, completionPercentage: 80, syllabusNotes: 'TCP/IP, Routing protocols completed. Application layer remaining.', createdAt: now, updatedAt: now },
    { id: 'sub_4', code: 'CS501', name: 'Software Engineering', departmentId: 'dept_cse', semester: 5, credits: 3, facultyId: 'fac_4', facultyUserId: null, facultyName: 'Ms. Deepika Reddy', totalUnits: 5, completedUnits: 3, pendingUnits: 2, completionPercentage: 60, syllabusNotes: 'SDLC, Agile, UML covered. Testing & DevOps pending.', createdAt: now, updatedAt: now },
    { id: 'sub_5', code: 'EC701', name: 'VLSI Design', departmentId: 'dept_ece', semester: 7, credits: 4, facultyId: 'fac_6', facultyUserId: null, facultyName: 'Dr. Sunita Kulkarni', totalUnits: 5, completedUnits: 4, pendingUnits: 1, completionPercentage: 80, syllabusNotes: 'CMOS logic and layout completed.', createdAt: now, updatedAt: now },
  ];

  const staffAttendance: StaffAttendance[] = [];
  const cseFacs = faculty.filter((f) => f.departmentId === 'dept_cse');
  let saIdx = 1;
  for (let d = 5; d >= 0; d--) {
    const date = daysAgo(d);
    cseFacs.forEach((f, i) => {
      let status: StaffAttendance['status'] = 'Present';
      let remarks = '';
      if (d === 2 && i === 3) { status = 'Leave'; remarks = 'Approved casual leave'; }
      else if (d === 4 && i === 4) { status = 'Absent'; remarks = 'Unplanned absence'; }
      else if (d === 0 && i === 2) { status = 'Leave'; remarks = 'Conference travel'; }
      staffAttendance.push({
        id: `sa_${saIdx++}`, facultyId: f.id, facultyUserId: f.userId, facultyName: f.name,
        staffId: f.staffId, designation: f.designation, departmentId: f.departmentId,
        date, status, remarks, markedBy: 'usr_hod_cse', createdAt: now, updatedAt: now,
      });
    });
  }

  const studentAttendance: StudentAttendance[] = [];
  const sem7 = students.filter((s) => s.departmentId === 'dept_cse' && s.semester === 7);
  let staIdx = 1;
  for (let d = 4; d >= 0; d--) {
    const date = daysAgo(d);
    for (const sub of subjects.slice(0, 3)) {
      sem7.forEach((st, idx) => {
        const absent = (idx === 4 && d % 2 === 0) || (idx === 2 && d === 1 && sub.id === 'sub_2') || (idx === 1 && d === 0 && sub.id === 'sub_1');
        studentAttendance.push({
          id: `sta_${staIdx++}`, studentId: st.id, rollNumber: st.rollNumber, studentName: st.name,
          subjectId: sub.id, subjectCode: sub.code, subjectName: sub.name,
          departmentId: 'dept_cse', semester: 7, section: 'A', date,
          status: absent ? 'Absent' : 'Present', markedBy: sub.facultyUserId || 'usr_fac_cse1',
          createdAt: now, updatedAt: now,
        });
      });
    }
  }

  const syllabusReports: SyllabusReport[] = [
    { id: 'syl_1', subjectId: 'sub_1', subjectCode: 'CS701', subjectName: 'Database Management Systems', semester: 7, departmentId: 'dept_cse', facultyId: 'fac_2', facultyUserId: 'usr_fac_cse1', submittedByName: 'Prof. Ananya Sharma', totalUnits: 5, completedUnits: 4, pendingUnits: 1, completionPercentage: 80, topicSummary: 'Completed Unit 4: Transaction Management & Concurrency Control.', reportDate: daysAgo(2), submittedBy: 'usr_fac_cse1', createdAt: now },
    { id: 'syl_2', subjectId: 'sub_2', subjectCode: 'CS702', subjectName: 'Machine Learning', semester: 7, departmentId: 'dept_cse', facultyId: 'fac_2', facultyUserId: 'usr_fac_cse1', submittedByName: 'Prof. Ananya Sharma', totalUnits: 5, completedUnits: 3, pendingUnits: 2, completionPercentage: 60, topicSummary: 'Completed Unit 3: Decision Trees, Random Forests & SVM.', reportDate: daysAgo(1), submittedBy: 'usr_fac_cse1', createdAt: now },
    { id: 'syl_3', subjectId: 'sub_3', subjectCode: 'CS703', subjectName: 'Computer Networks', semester: 7, departmentId: 'dept_cse', facultyId: 'fac_3', facultyUserId: 'usr_fac_cse2', submittedByName: 'Dr. Karthik Varma', totalUnits: 5, completedUnits: 4, pendingUnits: 1, completionPercentage: 80, topicSummary: 'Completed Unit 4: TCP Congestion Control & Flow Control.', reportDate: daysAgo(3), submittedBy: 'usr_fac_cse2', createdAt: now },
  ];

  const feeSeeds = [
    { id: 'fee_1', stu: students[0], total: 95000, tx: { id: 'tx_1', amt: 95000, method: 'NEFT/RTGS' as const, ref: 'NEFT2610018821', rcpt: 'RCP-2026-0001', days: 18 } },
    { id: 'fee_2', stu: students[1], total: 95000, tx: { id: 'tx_2', amt: 60000, method: 'UPI' as const, ref: 'UPI26100991234', rcpt: 'RCP-2026-0002', days: 12 } },
    { id: 'fee_3', stu: students[2], total: 95000, tx: { id: 'tx_3', amt: 95000, method: 'Card' as const, ref: 'CRD26101144512', rcpt: 'RCP-2026-0003', days: 15 } },
    { id: 'fee_4', stu: students[3], total: 95000, tx: { id: 'tx_4', amt: 45000, method: 'UPI' as const, ref: 'UPI26101588321', rcpt: 'RCP-2026-0004', days: 9 } },
    { id: 'fee_5', stu: students[4], total: 95000, tx: null },
    { id: 'fee_6', stu: students[5], total: 95000, tx: { id: 'tx_5', amt: 95000, method: 'NEFT/RTGS' as const, ref: 'NEFT26102077641', rcpt: 'RCP-2026-0005', days: 20 } },
    { id: 'fee_7', stu: students[6], total: 90000, tx: { id: 'tx_6', amt: 50000, method: 'Demand Draft' as const, ref: 'DD202699231', rcpt: 'RCP-2026-0006', days: 14 } },
    { id: 'fee_8', stu: students[8], total: 92000, tx: { id: 'tx_7', amt: 92000, method: 'UPI' as const, ref: 'UPI26102211904', rcpt: 'RCP-2026-0007', days: 11 } },
    { id: 'fee_9', stu: students[9], total: 92000, tx: { id: 'tx_8', amt: 42000, method: 'Card' as const, ref: 'CRD26102566712', rcpt: 'RCP-2026-0008', days: 6 } },
    { id: 'fee_10', stu: students[10], total: 92000, tx: null },
  ];

  const feeRecords: FeeRecord[] = [];
  const feeTransactions: FeeTransaction[] = [];
  for (const f of feeSeeds) {
    const paid = f.tx ? f.tx.amt : 0;
    const pending = f.total - paid;
    feeRecords.push({
      id: f.id, studentId: f.stu.id, rollNumber: f.stu.rollNumber, studentName: f.stu.name,
      departmentId: f.stu.departmentId, departmentCode: f.stu.branch,
      academicYear: '2026-27', semester: f.stu.semester,
      totalFee: f.total, paidAmount: paid, pendingAmount: pending, dueDate: daysAhead(20),
      paymentStatus: paid === 0 ? 'Unpaid' : pending === 0 ? 'Paid' : 'Partial',
      lastVerifiedTransactionId: f.tx ? f.tx.id : null, createdAt: now, updatedAt: now,
    });
    if (f.tx) {
      const paidAt = new Date(Date.now() - f.tx.days * 86400000).toISOString();
      feeTransactions.push({
        id: f.tx.id, feeRecordId: f.id, studentId: f.stu.id, rollNumber: f.stu.rollNumber,
        studentName: f.stu.name, departmentId: f.stu.departmentId, departmentCode: f.stu.branch,
        academicYear: '2026-27', semester: f.stu.semester,
        amount: f.tx.amt, paymentMethod: f.tx.method, transactionRef: f.tx.ref, receiptNumber: f.tx.rcpt,
        verified: true, verifiedBy: 'usr_ao', verifiedByName: 'Mr. Venkatesh Nair',
        notes: 'Semester tuition fee payment verified via bank statement.', paidAt, createdAt: paidAt,
      });
    }
  }

  const companies: Company[] = [
    { id: 'cmp_1', name: 'Razorpay', industry: 'FinTech', website: 'https://razorpay.com', hrName: 'Kavita Singh', hrEmail: 'campus@razorpay.com', hrPhone: '+91 80 4123 4567', location: 'Bengaluru', description: 'Leading payments and banking platform for Indian businesses.', createdAt: now, updatedAt: now },
    { id: 'cmp_2', name: 'Infosys', industry: 'IT Services', website: 'https://infosys.com', hrName: 'Ramesh Subramanian', hrEmail: 'university@infosys.com', hrPhone: '+91 80 2852 0261', location: 'Hyderabad / Pune', description: 'Global leader in next-generation digital services and consulting.', createdAt: now, updatedAt: now },
    { id: 'cmp_3', name: 'Qualcomm India', industry: 'Semiconductors', website: 'https://qualcomm.com', hrName: 'Anil Deshmukh', hrEmail: 'india.campus@qualcomm.com', hrPhone: '+91 40 6695 0000', location: 'Hyderabad', description: 'Wireless technology innovator specializing in 5G and SoC design.', createdAt: now, updatedAt: now },
  ];

  const jobNotifications: JobNotification[] = [
    { id: 'job_1', companyId: 'cmp_1', companyName: 'Razorpay', jobRole: 'Software Development Engineer - I', description: 'Design and ship scalable payment APIs and merchant dashboard experiences.', eligibilityCriteria: 'B.Tech CSE with CGPA >= 8.0 and zero active backlogs.', minCgpa: 8.0, maxBacklogs: 0, eligibleDepartments: ['dept_cse'], requiredSkills: 'TypeScript, React, Node.js, Go, SQL', salaryPackage: '₹18 LPA', jobLocation: 'Bengaluru (Hybrid)', applicationDeadline: daysAhead(14), expiryDate: daysAhead(16), status: 'Published', createdBy: 'usr_placement', createdAt: now, updatedAt: now },
    { id: 'job_2', companyId: 'cmp_2', companyName: 'Infosys', jobRole: 'Specialist Programmer', description: 'Work on full-stack enterprise digital transformation projects with global clients.', eligibilityCriteria: 'B.Tech CSE/ECE with CGPA >= 7.0 and zero active backlogs.', minCgpa: 7.0, maxBacklogs: 0, eligibleDepartments: ['dept_cse', 'dept_ece'], requiredSkills: 'Java, Python, SQL, Cloud Basics', salaryPackage: '₹9.5 LPA', jobLocation: 'Hyderabad / Pune', applicationDeadline: daysAhead(10), expiryDate: daysAhead(12), status: 'Published', createdBy: 'usr_placement', createdAt: now, updatedAt: now },
    { id: 'job_3', companyId: 'cmp_3', companyName: 'Qualcomm India', jobRole: 'Associate Embedded Engineer', description: 'Develop firmware and modem software for next-generation mobile chipsets.', eligibilityCriteria: 'B.Tech ECE/CSE with CGPA >= 7.5 and zero backlogs.', minCgpa: 7.5, maxBacklogs: 0, eligibleDepartments: ['dept_ece', 'dept_cse'], requiredSkills: 'Embedded C, Verilog, Linux, Computer Architecture', salaryPackage: '₹14.5 LPA', jobLocation: 'Hyderabad', applicationDeadline: daysAhead(21), expiryDate: daysAhead(24), status: 'Published', createdBy: 'usr_placement', createdAt: now, updatedAt: now },
  ];

  const jobApplications: JobApplication[] = [
    { id: 'app_1', notificationId: 'job_1', companyId: 'cmp_1', companyName: 'Razorpay', jobRole: 'Software Development Engineer - I', studentId: 'stu_1', rollNumber: '22CSE001', studentName: 'Aarav Mehta', departmentId: 'dept_cse', departmentCode: 'CSE', cgpa: 9.1, status: 'Selected', remarks: 'Strong system design and coding rounds.', appliedAt: now, updatedAt: now },
    { id: 'app_2', notificationId: 'job_1', companyId: 'cmp_1', companyName: 'Razorpay', jobRole: 'Software Development Engineer - I', studentId: 'stu_2', rollNumber: '22CSE002', studentName: 'Diya Iyer', departmentId: 'dept_cse', departmentCode: 'CSE', cgpa: 8.85, status: 'Shortlisted', remarks: 'Interview scheduled.', appliedAt: now, updatedAt: now },
    { id: 'app_3', notificationId: 'job_1', companyId: 'cmp_1', companyName: 'Razorpay', jobRole: 'Software Development Engineer - I', studentId: 'stu_4', rollNumber: '22CSE004', studentName: 'Sneha Krishnan', departmentId: 'dept_cse', departmentCode: 'CSE', cgpa: 8.6, status: 'Shortlisted', remarks: 'Strong DSA performance.', appliedAt: now, updatedAt: now },
    { id: 'app_4', notificationId: 'job_1', companyId: 'cmp_1', companyName: 'Razorpay', jobRole: 'Software Development Engineer - I', studentId: 'stu_6', rollNumber: '22CSE006', studentName: 'Neha Bansal', departmentId: 'dept_cse', departmentCode: 'CSE', cgpa: 9.3, status: 'Registered', remarks: 'Awaiting coding round slot.', appliedAt: now, updatedAt: now },
    { id: 'app_5', notificationId: 'job_2', companyId: 'cmp_2', companyName: 'Infosys', jobRole: 'Specialist Programmer', studentId: 'stu_3', rollNumber: '22CSE003', studentName: 'Rohan Kapoor', departmentId: 'dept_cse', departmentCode: 'CSE', cgpa: 7.9, status: 'Selected', remarks: 'Offer letter issued.', appliedAt: now, updatedAt: now },
    { id: 'app_6', notificationId: 'job_2', companyId: 'cmp_2', companyName: 'Infosys', jobRole: 'Specialist Programmer', studentId: 'stu_9', rollNumber: '22ECE001', studentName: 'Kiran Kumar', departmentId: 'dept_ece', departmentCode: 'ECE', cgpa: 8.4, status: 'Shortlisted', remarks: 'Technical interview scheduled.', appliedAt: now, updatedAt: now },
    { id: 'app_7', notificationId: 'job_2', companyId: 'cmp_2', companyName: 'Infosys', jobRole: 'Specialist Programmer', studentId: 'stu_10', rollNumber: '22ECE002', studentName: 'Pooja Verma', departmentId: 'dept_ece', departmentCode: 'ECE', cgpa: 7.8, status: 'Rejected', remarks: 'Did not clear coding cut-off.', appliedAt: now, updatedAt: now },
    { id: 'app_8', notificationId: 'job_3', companyId: 'cmp_3', companyName: 'Qualcomm India', jobRole: 'Associate Embedded Engineer', studentId: 'stu_9', rollNumber: '22ECE001', studentName: 'Kiran Kumar', departmentId: 'dept_ece', departmentCode: 'ECE', cgpa: 8.4, status: 'Shortlisted', remarks: 'Excellent Verilog score.', appliedAt: now, updatedAt: now },
  ];

  const announcements: Announcement[] = [
    { id: 'ann_1', title: 'Razorpay Campus Drive - Pre-Placement Talk', message: 'Mandatory pre-placement talk for shortlisted CSE final-year students on Friday at 10:30 AM in Main Auditorium.', category: 'Placement', priority: 'High', targetRoles: ['hod', 'faculty', 'placement'], expiryDate: daysAhead(14), published: true, createdBy: 'usr_placement', createdByName: 'Ms. Priya Menon', createdAt: now, updatedAt: now },
    { id: 'ann_2', title: 'Mid-Semester Syllabus Completion Audit', message: 'All CSE faculty members are requested to update Unit 4 progress and submit syllabus reports by end of this week.', category: 'Academic', priority: 'High', targetRoles: ['hod', 'faculty'], expiryDate: daysAhead(7), published: true, createdBy: 'usr_hod_cse', createdByName: 'Dr. Rajeshwar Rao', createdAt: now, updatedAt: now },
    { id: 'ann_3', title: 'Semester Tuition Fee Due Reminder', message: 'Students with pending dues for Academic Year 2026-27 must complete verified payments before the deadline.', category: 'Fee', priority: 'Normal', targetRoles: ['ao', 'hod'], expiryDate: daysAhead(20), published: true, createdBy: 'usr_ao', createdByName: 'Mr. Venkatesh Nair', createdAt: now, updatedAt: now },
  ];

  return {
    departments, users, faculty, students, subjects,
    staffAttendance, studentAttendance, syllabusReports,
    feeRecords, feeTransactions, companies, jobNotifications,
    jobApplications, announcements,
    auditLogs: [{ id: 'aud_1', entityType: 'system', entityId: 'init', action: 'SEED', summary: 'Initialized browser local database for GitHub Pages.', actorId: 'system', actorName: 'System', actorRole: 'hod', createdAt: now }],
    passwordResets: [],
  };
}

let cachedDb: BrowserDb | null = null;

async function getDb(): Promise<BrowserDb> {
  if (cachedDb) return cachedDb;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      cachedDb = JSON.parse(raw) as BrowserDb;
      return cachedDb;
    }
  } catch {
    // fall through to reseed
  }
  cachedDb = await seedBrowserDb();
  saveDb(cachedDb);
  return cachedDb;
}

function saveDb(db: BrowserDb) {
  cachedDb = db;
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function toPublicUser(u: StoredUser): UserProfile {
  const { passwordHash: _omit, ...rest } = u;
  return rest;
}

async function requireUser(): Promise<UserProfile> {
  const db = await getDb();
  const uid = localStorage.getItem(SESSION_KEY);
  const found = uid ? db.users.find((u) => u.id === uid && u.isActive) : null;
  if (!found) throw new Error('Authentication required. Please sign in again.');
  return toPublicUser(found);
}

function assertRole(user: UserProfile, allowed: UserProfile['role'][]) {
  if (!allowed.includes(user.role)) {
    throw new Error(`Forbidden: role "${user.role}" is not authorized for this action.`);
  }
}

function audit(db: BrowserDb, user: UserProfile, entityType: string, entityId: string, action: string, summary: string) {
  db.auditLogs.unshift({
    id: makeId('aud'), entityType, entityId, action, summary,
    actorId: user.id, actorName: user.name, actorRole: user.role, createdAt: nowIso(),
  });
}

export const browserRepository: DataRepository = {
  provider: 'browser',

  async login(email, password) {
    const db = await getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.isActive);
    const candidateHash = await hashPass(password);
    if (!user || user.passwordHash !== candidateHash) {
      throw new Error('Invalid email address or password.');
    }
    localStorage.setItem(SESSION_KEY, user.id);
    return { user: toPublicUser(user), token: `local_${user.id}` };
  },

  async logout() {
    localStorage.removeItem(SESSION_KEY);
  },

  async getCurrentUser() {
    const db = await getDb();
    const uid = localStorage.getItem(SESSION_KEY);
    const user = uid ? db.users.find((u) => u.id === uid && u.isActive) : null;
    return user ? toPublicUser(user) : null;
  },

  async forgotPassword(email) {
    const db = await getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      return { ok: true, message: 'If an account exists for that email, a reset token has been generated.' };
    }
    const token = makeId('rst');
    db.passwordResets.push({
      userId: user.id, token, expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(), used: false,
    });
    saveDb(db);
    return { ok: true, message: 'Reset token generated locally (no email server on GitHub Pages).', devResetToken: token };
  },

  async resetPassword(token, newPassword) {
    if (newPassword.length < 8) throw new Error('Password must be at least 8 characters.');
    const db = await getDb();
    const rec = db.passwordResets.find((r) => r.token === token && !r.used && r.expiresAt > nowIso());
    if (!rec) throw new Error('Reset token is invalid or expired.');
    const user = db.users.find((u) => u.id === rec.userId);
    if (!user) throw new Error('User not found.');
    user.passwordHash = await hashPass(newPassword);
    rec.used = true;
    saveDb(db);
    return { ok: true, message: 'Password updated. Please sign in.' };
  },

  async getDepartments() {
    await requireUser();
    return [...(await getDb()).departments];
  },

  async getAuditLogs(limit = 30) {
    const user = await requireUser();
    assertRole(user, ['hod', 'ao', 'placement']);
    return (await getDb()).auditLogs.slice(0, limit);
  },

  async getFaculty() {
    const user = await requireUser();
    const db = await getDb();
    return user.role === 'hod' || user.role === 'faculty'
      ? db.faculty.filter((f) => f.departmentId === user.departmentId)
      : [...db.faculty];
  },

  async createFaculty(input) {
    const user = await requireUser();
    assertRole(user, ['hod']);
    const db = await getDb();
    const staffId = String(input.staffId || '').trim().toUpperCase();
    const email = String(input.email || '').trim().toLowerCase();
    if (db.faculty.some((f) => f.staffId === staffId)) throw new Error('Duplicate record: staffId already exists.');
    if (db.faculty.some((f) => f.email === email)) throw new Error('Duplicate record: email already exists.');
    const deptId = input.departmentId || user.departmentId || 'dept_cse';
    if (deptId !== user.departmentId) throw new Error('Forbidden: cross-department access is restricted.');
    const record: Faculty = {
      id: makeId('fac'), staffId, userId: null, name: String(input.name || ''), departmentId: deptId,
      designation: String(input.designation || ''), email, phone: String(input.phone || ''),
      employmentType: (input.employmentType || 'Permanent') as Faculty['employmentType'],
      joiningDate: String(input.joiningDate || daysAgo(0)),
      qualification: String(input.qualification || ''), specialization: String(input.specialization || ''),
      status: (input.status || 'Active') as Faculty['status'], createdAt: nowIso(), updatedAt: nowIso(),
    };
    db.faculty.push(record);
    audit(db, user, 'faculty', record.id, 'CREATE', `Added staff ${record.staffId} (${record.name})`);
    saveDb(db);
    return record;
  },

  async updateFaculty(id, input) {
    const user = await requireUser();
    assertRole(user, ['hod']);
    const db = await getDb();
    const item = db.faculty.find((f) => f.id === id);
    if (!item) throw new Error('Staff member not found.');
    if (item.departmentId !== user.departmentId) throw new Error('Forbidden: cross-department access is restricted.');
    Object.assign(item, input, { id: item.id, departmentId: item.departmentId, updatedAt: nowIso() });
    audit(db, user, 'faculty', id, 'UPDATE', `Updated staff ${item.staffId}`);
    saveDb(db);
    return { ...item };
  },

  async deleteFaculty(id) {
    const user = await requireUser();
    assertRole(user, ['hod']);
    const db = await getDb();
    const item = db.faculty.find((f) => f.id === id);
    if (!item || item.departmentId !== user.departmentId) throw new Error('Staff member not found or forbidden.');
    db.faculty = db.faculty.filter((f) => f.id !== id);
    db.staffAttendance = db.staffAttendance.filter((a) => a.facultyId !== id);
    saveDb(db);
  },

  async getStudents(filters) {
    const user = await requireUser();
    const db = await getDb();
    let list = db.students;
    if (user.role === 'hod' || user.role === 'faculty') list = list.filter((s) => s.departmentId === user.departmentId);
    else if (filters?.departmentId) list = list.filter((s) => s.departmentId === filters.departmentId);
    if (filters?.semester) list = list.filter((s) => s.semester === filters.semester);
    return [...list].sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));
  },

  async createStudent(input) {
    const user = await requireUser();
    assertRole(user, ['hod']);
    const db = await getDb();
    const rollNumber = String(input.rollNumber || '').trim().toUpperCase();
    const email = String(input.email || '').trim().toLowerCase();
    if (db.students.some((s) => s.rollNumber === rollNumber)) throw new Error('Duplicate record: rollNumber already exists.');
    if (db.students.some((s) => s.email === email)) throw new Error('Duplicate record: email already exists.');
    const deptId = input.departmentId || user.departmentId || 'dept_cse';
    if (deptId !== user.departmentId) throw new Error('Forbidden: cross-department access is restricted.');
    const record: Student = {
      id: makeId('stu'), rollNumber, name: String(input.name || ''), departmentId: deptId,
      branch: String(input.branch || 'CSE'), academicYear: String(input.academicYear || '2026-27'),
      year: Number(input.year || 1), semester: Number(input.semester || 1), section: String(input.section || 'A'),
      email, phone: String(input.phone || ''), guardianPhone: String(input.guardianPhone || ''),
      cgpa: Number(input.cgpa || 0), backlogs: Number(input.backlogs || 0), skills: String(input.skills || ''),
      status: (input.status || 'Active') as Student['status'], createdAt: nowIso(), updatedAt: nowIso(),
    };
    db.students.push(record);
    audit(db, user, 'student', record.id, 'CREATE', `Added student ${rollNumber} (${record.name})`);
    saveDb(db);
    return record;
  },

  async updateStudent(id, input) {
    const user = await requireUser();
    assertRole(user, ['hod']);
    const db = await getDb();
    const item = db.students.find((s) => s.id === id);
    if (!item || item.departmentId !== user.departmentId) throw new Error('Student not found or forbidden.');
    Object.assign(item, input, { id: item.id, departmentId: item.departmentId, updatedAt: nowIso() });
    db.feeRecords.filter((f) => f.studentId === id).forEach((f) => { f.studentName = item.name; });
    db.jobApplications.filter((a) => a.studentId === id).forEach((a) => { a.studentName = item.name; a.cgpa = item.cgpa; });
    saveDb(db);
    return { ...item };
  },

  async deleteStudent(id) {
    const user = await requireUser();
    assertRole(user, ['hod']);
    const db = await getDb();
    db.students = db.students.filter((s) => s.id !== id);
    db.studentAttendance = db.studentAttendance.filter((a) => a.studentId !== id);
    saveDb(db);
  },

  async getStaffAttendance(filters) {
    const user = await requireUser();
    assertRole(user, ['hod', 'faculty']);
    const db = await getDb();
    let list = db.staffAttendance.filter((a) => a.departmentId === user.departmentId);
    if (user.role === 'faculty') list = list.filter((a) => a.facultyUserId === user.id);
    if (filters?.date) list = list.filter((a) => a.date === filters.date);
    if (filters?.month) list = list.filter((a) => a.date.startsWith(filters.month!));
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  },

  async markStaffAttendanceBulk(date, records) {
    const user = await requireUser();
    assertRole(user, ['hod']);
    const db = await getDb();
    for (const r of records) {
      const fac = db.faculty.find((f) => f.id === r.facultyId && f.departmentId === user.departmentId);
      if (!fac) throw new Error('Unauthorized faculty record.');
      const existing = db.staffAttendance.find((a) => a.facultyId === fac.id && a.date === date);
      if (existing) {
        existing.status = r.status;
        existing.remarks = r.remarks || '';
        existing.updatedAt = nowIso();
      } else {
        db.staffAttendance.push({
          id: makeId('sa'), facultyId: fac.id, facultyUserId: fac.userId, facultyName: fac.name,
          staffId: fac.staffId, designation: fac.designation, departmentId: fac.departmentId,
          date, status: r.status, remarks: r.remarks || '', markedBy: user.id, createdAt: nowIso(), updatedAt: nowIso(),
        });
      }
    }
    saveDb(db);
    return { ok: true, count: records.length, date };
  },

  async getStudentAttendance(filters) {
    const user = await requireUser();
    assertRole(user, ['hod', 'faculty', 'placement']);
    const db = await getDb();
    let list = user.role === 'placement' ? db.studentAttendance : db.studentAttendance.filter((a) => a.departmentId === user.departmentId);
    if (filters?.subjectId) list = list.filter((a) => a.subjectId === filters.subjectId);
    if (filters?.date) list = list.filter((a) => a.date === filters.date);
    if (filters?.month) list = list.filter((a) => a.date.startsWith(filters.month!));
    if (filters?.status) list = list.filter((a) => a.status === filters.status);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  },

  async markStudentAttendanceBulk(subjectId, date, records) {
    const user = await requireUser();
    assertRole(user, ['faculty', 'hod']);
    const db = await getDb();
    const sub = db.subjects.find((s) => s.id === subjectId && s.departmentId === user.departmentId);
    if (!sub) throw new Error('Subject not found or forbidden.');
    for (const r of records) {
      const stu = db.students.find((s) => s.id === r.studentId && s.departmentId === sub.departmentId);
      if (!stu) continue;
      const existing = db.studentAttendance.find((a) => a.studentId === stu.id && a.subjectId === sub.id && a.date === date);
      if (existing) {
        existing.status = r.status;
        existing.updatedAt = nowIso();
      } else {
        db.studentAttendance.push({
          id: makeId('sta'), studentId: stu.id, rollNumber: stu.rollNumber, studentName: stu.name,
          subjectId: sub.id, subjectCode: sub.code, subjectName: sub.name,
          departmentId: sub.departmentId, semester: stu.semester, section: stu.section,
          date, status: r.status, markedBy: user.id, createdAt: nowIso(), updatedAt: nowIso(),
        });
      }
    }
    saveDb(db);
    return { ok: true, count: records.length, date };
  },

  async getSubjects() {
    const user = await requireUser();
    const db = await getDb();
    return user.role === 'hod' || user.role === 'faculty'
      ? db.subjects.filter((s) => s.departmentId === user.departmentId)
      : [...db.subjects];
  },

  async createSubject(input) {
    const user = await requireUser();
    assertRole(user, ['hod']);
    const db = await getDb();
    const totalUnits = Number(input.totalUnits || 5);
    const sub: Subject = {
      id: makeId('sub'), code: String(input.code || '').toUpperCase(), name: String(input.name || ''),
      departmentId: user.departmentId || 'dept_cse', semester: Number(input.semester || 1),
      credits: Number(input.credits || 3), facultyId: input.facultyId || null, facultyUserId: input.facultyUserId || null,
      totalUnits, completedUnits: 0, pendingUnits: totalUnits, completionPercentage: 0,
      syllabusNotes: String(input.syllabusNotes || ''), createdAt: nowIso(), updatedAt: nowIso(),
    };
    db.subjects.push(sub);
    saveDb(db);
    return sub;
  },

  async updateSyllabusProgress(subjectId, input) {
    const user = await requireUser();
    assertRole(user, ['faculty', 'hod']);
    const db = await getDb();
    const sub = db.subjects.find((s) => s.id === subjectId && s.departmentId === user.departmentId);
    if (!sub) throw new Error('Subject not found or forbidden.');
    const totalUnits = input.totalUnits ?? sub.totalUnits;
    if (input.completedUnits < 0 || input.completedUnits > totalUnits) {
      throw new Error(`Completed units must be between 0 and ${totalUnits}.`);
    }
    sub.totalUnits = totalUnits;
    sub.completedUnits = input.completedUnits;
    sub.pendingUnits = totalUnits - input.completedUnits;
    sub.completionPercentage = Math.round((input.completedUnits / totalUnits) * 100);
    sub.syllabusNotes = input.syllabusNotes ?? sub.syllabusNotes;
    sub.updatedAt = nowIso();
    db.syllabusReports.unshift({
      id: makeId('syl'), subjectId: sub.id, subjectCode: sub.code, subjectName: sub.name, semester: sub.semester,
      departmentId: sub.departmentId, facultyId: sub.facultyId, facultyUserId: user.id, submittedByName: user.name,
      totalUnits, completedUnits: sub.completedUnits, pendingUnits: sub.pendingUnits,
      completionPercentage: sub.completionPercentage, topicSummary: input.topicSummary || sub.syllabusNotes,
      reportDate: input.reportDate || daysAgo(0), submittedBy: user.id, createdAt: nowIso(),
    });
    saveDb(db);
    return { ...sub };
  },

  async getSyllabusReports() {
    const user = await requireUser();
    assertRole(user, ['hod', 'faculty']);
    return (await getDb()).syllabusReports.filter((r) => r.departmentId === user.departmentId);
  },

  async getFeeRecords(filters) {
    const user = await requireUser();
    assertRole(user, ['ao', 'hod']);
    const db = await getDb();
    let list = user.role === 'hod' ? db.feeRecords.filter((f) => f.departmentId === user.departmentId) : db.feeRecords;
    if (filters?.departmentId && user.role === 'ao') list = list.filter((f) => f.departmentId === filters.departmentId);
    if (filters?.paymentStatus) list = list.filter((f) => f.paymentStatus === filters.paymentStatus);
    return [...list];
  },

  async createFeeRecord(input) {
    const user = await requireUser();
    assertRole(user, ['ao']);
    const db = await getDb();
    const stu = db.students.find((s) => s.id === input.studentId);
    if (!stu) throw new Error('Student not found.');
    const rec: FeeRecord = {
      id: makeId('fee'), studentId: stu.id, rollNumber: stu.rollNumber, studentName: stu.name,
      departmentId: stu.departmentId, departmentCode: stu.branch, academicYear: input.academicYear,
      semester: input.semester, totalFee: input.totalFee, paidAmount: 0, pendingAmount: input.totalFee,
      dueDate: input.dueDate, paymentStatus: 'Unpaid', lastVerifiedTransactionId: null, createdAt: nowIso(), updatedAt: nowIso(),
    };
    db.feeRecords.push(rec);
    saveDb(db);
    return rec;
  },

  async updateFeeRecord(id, input) {
    const user = await requireUser();
    assertRole(user, ['ao']);
    const db = await getDb();
    const rec = db.feeRecords.find((f) => f.id === id);
    if (!rec) throw new Error('Fee record not found.');
    const totalFee = input.totalFee ?? rec.totalFee;
    if (totalFee < rec.paidAmount) throw new Error(`Total fee must be >= paid amount (₹${rec.paidAmount}).`);
    rec.totalFee = totalFee;
    rec.dueDate = input.dueDate ?? rec.dueDate;
    rec.pendingAmount = totalFee - rec.paidAmount;
    rec.paymentStatus = rec.paidAmount === 0 ? 'Unpaid' : rec.pendingAmount === 0 ? 'Paid' : 'Partial';
    rec.updatedAt = nowIso();
    saveDb(db);
    return { ...rec };
  },

  async getFeeTransactions(feeRecordId) {
    const user = await requireUser();
    assertRole(user, ['ao', 'hod']);
    const db = await getDb();
    let list = user.role === 'hod' ? db.feeTransactions.filter((t) => t.departmentId === user.departmentId) : db.feeTransactions;
    if (feeRecordId) list = list.filter((t) => t.feeRecordId === feeRecordId);
    return [...list].sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  },

  async recordVerifiedPayment(feeRecordId, input) {
    const user = await requireUser();
    assertRole(user, ['ao']);
    if (!input.verified) throw new Error('Payment must be explicitly verified before recording.');
    const db = await getDb();
    const rec = db.feeRecords.find((f) => f.id === feeRecordId);
    if (!rec) throw new Error('Fee record not found.');
    if (input.amount <= 0 || input.amount > rec.pendingAmount) {
      throw new Error(`Amount must be between ₹1 and ₹${rec.pendingAmount}.`);
    }
    const ref = input.transactionRef.trim().toUpperCase();
    if (ref.length < 5) throw new Error('Verified transaction reference (min 5 chars) is required.');
    if (db.feeTransactions.some((t) => t.transactionRef === ref)) throw new Error('Duplicate transaction reference.');
    const tx: FeeTransaction = {
      id: makeId('tx'), feeRecordId: rec.id, studentId: rec.studentId, rollNumber: rec.rollNumber,
      studentName: rec.studentName, departmentId: rec.departmentId, departmentCode: rec.departmentCode,
      academicYear: rec.academicYear, semester: rec.semester, amount: input.amount,
      paymentMethod: input.paymentMethod, transactionRef: ref,
      receiptNumber: `RCP-${new Date().getFullYear()}-${String(db.feeTransactions.length + 1).padStart(4, '0')}`,
      verified: true, verifiedBy: user.id, verifiedByName: user.name,
      notes: input.notes || '', paidAt: input.paidAt ? `${input.paidAt}T12:00:00.000Z` : nowIso(), createdAt: nowIso(),
    };
    db.feeTransactions.unshift(tx);
    rec.paidAmount += input.amount;
    rec.pendingAmount = Math.max(0, rec.totalFee - rec.paidAmount);
    rec.paymentStatus = rec.pendingAmount === 0 ? 'Paid' : 'Partial';
    rec.lastVerifiedTransactionId = tx.id;
    rec.updatedAt = nowIso();
    audit(db, user, 'feeTransaction', tx.id, 'VERIFY_PAYMENT', `Verified ₹${tx.amount} (${tx.transactionRef}) for ${rec.rollNumber}`);
    saveDb(db);
    return { transaction: tx, feeRecord: { ...rec } };
  },

  async getCompanies() {
    await requireUser();
    return [...(await getDb()).companies];
  },

  async createCompany(input) {
    const user = await requireUser();
    assertRole(user, ['placement']);
    const db = await getDb();
    const rec = { id: makeId('cmp'), ...input, createdAt: nowIso(), updatedAt: nowIso() } as Company;
    db.companies.push(rec);
    saveDb(db);
    return rec;
  },

  async updateCompany(id, input) {
    const user = await requireUser();
    assertRole(user, ['placement']);
    const db = await getDb();
    const item = db.companies.find((c) => c.id === id);
    if (!item) throw new Error('Company not found.');
    Object.assign(item, input, { id, updatedAt: nowIso() });
    saveDb(db);
    return { ...item };
  },

  async deleteCompany(id) {
    const user = await requireUser();
    assertRole(user, ['placement']);
    const db = await getDb();
    db.companies = db.companies.filter((c) => c.id !== id);
    db.jobNotifications = db.jobNotifications.filter((j) => j.companyId !== id);
    saveDb(db);
  },

  async getJobNotifications() {
    await requireUser();
    return [...(await getDb()).jobNotifications];
  },

  async createJobNotification(input) {
    const user = await requireUser();
    assertRole(user, ['placement']);
    const db = await getDb();
    const rec = { id: makeId('job'), ...input, createdBy: user.id, createdAt: nowIso(), updatedAt: nowIso() } as JobNotification;
    db.jobNotifications.unshift(rec);
    saveDb(db);
    return rec;
  },

  async updateJobNotification(id, input) {
    const user = await requireUser();
    assertRole(user, ['placement']);
    const db = await getDb();
    const item = db.jobNotifications.find((j) => j.id === id);
    if (!item) throw new Error('Job notification not found.');
    Object.assign(item, input, { id, updatedAt: nowIso() });
    saveDb(db);
    return { ...item };
  },

  async deleteJobNotification(id) {
    const user = await requireUser();
    assertRole(user, ['placement']);
    const db = await getDb();
    db.jobNotifications = db.jobNotifications.filter((j) => j.id !== id);
    saveDb(db);
  },

  async getJobApplications(filters) {
    const user = await requireUser();
    assertRole(user, ['placement', 'hod']);
    const db = await getDb();
    let list = user.role === 'hod' ? db.jobApplications.filter((a) => a.departmentId === user.departmentId) : db.jobApplications;
    if (filters?.notificationId) list = list.filter((a) => a.notificationId === filters.notificationId);
    if (filters?.status) list = list.filter((a) => a.status === filters.status);
    return [...list];
  },

  async registerStudentForJob(input) {
    const user = await requireUser();
    assertRole(user, ['placement']);
    const db = await getDb();
    const job = db.jobNotifications.find((j) => j.id === input.notificationId);
    const stu = db.students.find((s) => s.id === input.studentId);
    if (!job || !stu) throw new Error('Job or student not found.');
    if (!job.eligibleDepartments.includes(stu.departmentId)) throw new Error('Student department is not eligible.');
    if (stu.cgpa < job.minCgpa) throw new Error(`Student CGPA (${stu.cgpa}) is below minimum (${job.minCgpa}).`);
    if (stu.backlogs > job.maxBacklogs) throw new Error(`Student has ${stu.backlogs} backlogs (max ${job.maxBacklogs}).`);
    if (db.jobApplications.some((a) => a.notificationId === job.id && a.studentId === stu.id)) {
      throw new Error('Student is already registered for this drive.');
    }
    const app: JobApplication = {
      id: makeId('app'), notificationId: job.id, companyId: job.companyId, companyName: job.companyName,
      jobRole: job.jobRole, studentId: stu.id, rollNumber: stu.rollNumber, studentName: stu.name,
      departmentId: stu.departmentId, departmentCode: stu.branch, cgpa: stu.cgpa,
      status: 'Registered', remarks: input.remarks || '', appliedAt: nowIso(), updatedAt: nowIso(),
    };
    db.jobApplications.unshift(app);
    saveDb(db);
    return app;
  },

  async updateApplicationStatus(id, status: ApplicationStatus, remarks) {
    const user = await requireUser();
    assertRole(user, ['placement']);
    const db = await getDb();
    const app = db.jobApplications.find((a) => a.id === id);
    if (!app) throw new Error('Application not found.');
    app.status = status;
    if (remarks !== undefined) app.remarks = remarks;
    app.updatedAt = nowIso();
    saveDb(db);
    return { ...app };
  },

  async deleteJobApplication(id) {
    const user = await requireUser();
    assertRole(user, ['placement']);
    const db = await getDb();
    db.jobApplications = db.jobApplications.filter((a) => a.id !== id);
    saveDb(db);
  },

  async getAnnouncements() {
    await requireUser();
    return [...(await getDb()).announcements];
  },

  async createAnnouncement(input) {
    const user = await requireUser();
    assertRole(user, ['placement', 'hod']);
    const db = await getDb();
    const rec = {
      id: makeId('ann'), ...input, published: input.published ?? true,
      createdBy: user.id, createdByName: user.name, createdAt: nowIso(), updatedAt: nowIso(),
    } as Announcement;
    db.announcements.unshift(rec);
    saveDb(db);
    return rec;
  },

  async updateAnnouncement(id, input) {
    const user = await requireUser();
    assertRole(user, ['placement', 'hod']);
    const db = await getDb();
    const item = db.announcements.find((a) => a.id === id);
    if (!item) throw new Error('Announcement not found.');
    Object.assign(item, input, { id, updatedAt: nowIso() });
    saveDb(db);
    return { ...item };
  },

  async deleteAnnouncement(id) {
    const user = await requireUser();
    assertRole(user, ['placement', 'hod']);
    const db = await getDb();
    db.announcements = db.announcements.filter((a) => a.id !== id);
    saveDb(db);
  },

  async getHodAnalytics(): Promise<HodAnalytics> {
    const [students, faculty, staffAtt, stuAtt, subjects, apps] = await Promise.all([
      this.getStudents(), this.getFaculty(), this.getStaffAttendance(),
      this.getStudentAttendance(), this.getSubjects(), this.getJobApplications({ status: 'Selected' }),
    ]);
    const staffPresent = staffAtt.filter((r) => r.status === 'Present').length;
    const stuPresent = stuAtt.filter((r) => r.status === 'Present').length;
    const byDate = new Map<string, { present: number; absent: number }>();
    for (const r of stuAtt) {
      const cur = byDate.get(r.date) || { present: 0, absent: 0 };
      if (r.status === 'Present') cur.present += 1; else cur.absent += 1;
      byDate.set(r.date, cur);
    }
    return {
      totalStudents: students.length, totalFaculty: faculty.length,
      staffAttendancePct: staffAtt.length ? Math.round((staffPresent / staffAtt.length) * 100) : 0,
      studentAttendancePct: stuAtt.length ? Math.round((stuPresent / stuAtt.length) * 100) : 0,
      avgSyllabusCompletion: subjects.length ? Math.round(subjects.reduce((s, r) => s + r.completionPercentage, 0) / subjects.length) : 0,
      placementSelected: new Set(apps.map((a) => a.studentId)).size,
      subjectPerformance: subjects.map((sub) => {
        const rows = stuAtt.filter((r) => r.subjectId === sub.id);
        const pres = rows.filter((r) => r.status === 'Present').length;
        return { code: sub.code, name: sub.name, syllabusCompletion: sub.completionPercentage, attendancePct: rows.length ? Math.round((pres / rows.length) * 100) : 0 };
      }),
      dailyStudentTrend: Array.from(byDate.entries()).sort(([a], [b]) => a.localeCompare(b)).slice(-14).map(([date, v]) => ({
        date: date.slice(5), present: v.present, absent: v.absent, percentage: Math.round((v.present / (v.present + v.absent)) * 100),
      })),
      recentAbsent: stuAtt.filter((r) => r.status === 'Absent').slice(0, 8).map((r) => ({
        date: r.date, rollNumber: r.rollNumber || '', studentName: r.studentName || '', subjectCode: r.subjectCode || '',
      })),
    };
  },

  async getFacultyAnalytics(): Promise<FacultyAnalytics> {
    const [subjects, att, students, reports] = await Promise.all([
      this.getSubjects(), this.getStaffAttendance(), this.getStudents(), this.getSyllabusReports(),
    ]);
    const present = att.filter((r) => r.status === 'Present').length;
    return {
      assignedSubjectsCount: subjects.length,
      avgSyllabusCompletion: subjects.length ? Math.round(subjects.reduce((s, r) => s + r.completionPercentage, 0) / subjects.length) : 0,
      myAttendancePct: att.length ? Math.round((present / att.length) * 100) : 0,
      myTotalDays: att.length, myPresentDays: present, myLeaves: att.filter((r) => r.status === 'Leave').length,
      departmentStudents: students.length, subjects, recentReports: reports.slice(0, 5),
    };
  },

  async getAoAnalytics(): Promise<AoAnalytics> {
    const [fees, txs, depts] = await Promise.all([this.getFeeRecords(), this.getFeeTransactions(), this.getDepartments()]);
    const totalFees = fees.reduce((s, f) => s + f.totalFee, 0);
    const totalCollected = fees.reduce((s, f) => s + f.paidAmount, 0);
    return {
      totalFees, totalCollected, totalPending: fees.reduce((s, f) => s + f.pendingAmount, 0),
      totalRecords: fees.length, paidCount: fees.filter((f) => f.paymentStatus === 'Paid').length,
      partialCount: fees.filter((f) => f.paymentStatus === 'Partial').length,
      unpaidCount: fees.filter((f) => f.paymentStatus === 'Unpaid').length,
      collectionRate: totalFees ? Math.round((totalCollected / totalFees) * 100) : 0,
      totalTransactions: txs.length,
      deptBreakdown: depts.map((d) => {
        const df = fees.filter((f) => f.departmentId === d.id);
        return { department: d.code, totalFees: df.reduce((s, f) => s + f.totalFee, 0), collected: df.reduce((s, f) => s + f.paidAmount, 0), pending: df.reduce((s, f) => s + f.pendingAmount, 0) };
      }),
      methodBreakdown: Object.entries(txs.reduce<Record<string, { count: number; amount: number }>>((acc, t) => {
        acc[t.paymentMethod] = acc[t.paymentMethod] || { count: 0, amount: 0 };
        acc[t.paymentMethod].count += 1; acc[t.paymentMethod].amount += t.amount;
        return acc;
      }, {})).map(([paymentMethod, v]) => ({ paymentMethod, ...v })),
    };
  },

  async getPlacementAnalytics(): Promise<PlacementAnalytics> {
    const [companies, jobs, apps, anns] = await Promise.all([
      this.getCompanies(), this.getJobNotifications(), this.getJobApplications(), this.getAnnouncements(),
    ]);
    return {
      totalCompanies: companies.length, totalJobs: jobs.length,
      activeJobs: jobs.filter((j) => j.status === 'Published').length,
      totalRegistrations: apps.length, shortlisted: apps.filter((a) => a.status === 'Shortlisted').length,
      selected: apps.filter((a) => a.status === 'Selected').length,
      rejected: apps.filter((a) => a.status === 'Rejected').length,
      pendingReview: apps.filter((a) => a.status === 'Registered').length,
      activeAnnouncements: anns.filter((a) => a.published).length,
      byCompany: Object.entries(apps.reduce<Record<string, { registered: number; shortlisted: number; selected: number }>>((acc, a) => {
        acc[a.companyName] = acc[a.companyName] || { registered: 0, shortlisted: 0, selected: 0 };
        acc[a.companyName].registered += 1;
        if (a.status === 'Shortlisted') acc[a.companyName].shortlisted += 1;
        if (a.status === 'Selected') acc[a.companyName].selected += 1;
        return acc;
      }, {})).map(([companyName, v]) => ({ companyName, ...v })),
    };
  },
};
