import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import { getFirebaseClients } from '../lib/firebase';
import type {
  Announcement,
  AoAnalytics,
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

function nowIso() {
  return new Date().toISOString();
}

function makeId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function listCollection<T>(name: string, constraints: QueryConstraint[] = []): Promise<T[]> {
  const { db } = getFirebaseClients();
  const q = constraints.length ? query(collection(db, name), ...constraints) : collection(db, name);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
}

async function fetchProfile(): Promise<UserProfile> {
  const { auth, db } = getFirebaseClients();
  const current = auth.currentUser;
  if (!current) throw new Error('Not authenticated');
  const snap = await getDoc(doc(db, 'users', current.uid));
  if (!snap.exists()) {
    throw new Error('User profile document missing in Firestore users collection.');
  }
  return { id: snap.id, ...(snap.data() as Omit<UserProfile, 'id'>) };
}

export const firebaseRepository: DataRepository = {
  provider: 'firebase',

  async login(email, password) {
    const { auth } = getFirebaseClients();
    await signInWithEmailAndPassword(auth, email, password);
    const user = await fetchProfile();
    return { user };
  },

  async logout() {
    const { auth } = getFirebaseClients();
    await signOut(auth);
  },

  async getCurrentUser() {
    const { auth } = getFirebaseClients();
    if (!auth.currentUser) return null;
    try {
      return await fetchProfile();
    } catch {
      return null;
    }
  },

  async forgotPassword(email) {
    const { auth } = getFirebaseClients();
    await sendPasswordResetEmail(auth, email);
    return { ok: true, message: 'Password reset link sent via Firebase Authentication.' };
  },

  async resetPassword() {
    throw new Error('In Firebase mode, complete password reset via the emailed link.');
  },

  getDepartments: () => listCollection<Department>('departments'),
  getAuditLogs: async (limit = 30) => {
    const logs = await listCollection<AuditLog>('auditLogs');
    return logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
  },

  async getFaculty() {
    const me = await fetchProfile();
    const constraints = me.role === 'hod' || me.role === 'faculty'
      ? [where('departmentId', '==', me.departmentId)]
      : [];
    return listCollection<Faculty>('faculty', constraints);
  },

  async createFaculty(input) {
    const { db } = getFirebaseClients();
    const me = await fetchProfile();
    const id = makeId('fac');
    const record: Faculty = {
      id,
      staffId: String(input.staffId || '').toUpperCase(),
      userId: null,
      name: String(input.name || ''),
      departmentId: String(input.departmentId || me.departmentId || ''),
      designation: String(input.designation || ''),
      email: String(input.email || '').toLowerCase(),
      phone: String(input.phone || ''),
      employmentType: (input.employmentType || 'Permanent') as Faculty['employmentType'],
      joiningDate: String(input.joiningDate || nowIso().slice(0, 10)),
      qualification: String(input.qualification || ''),
      specialization: String(input.specialization || ''),
      status: (input.status || 'Active') as Faculty['status'],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await setDoc(doc(db, 'faculty', id), record);
    return record;
  },

  async updateFaculty(id, input) {
    const { db } = getFirebaseClients();
    const ref = doc(db, 'faculty', id);
    await updateDoc(ref, { ...input, updatedAt: nowIso() });
    const snap = await getDoc(ref);
    return { id: snap.id, ...(snap.data() as Omit<Faculty, 'id'>) };
  },

  async deleteFaculty(id) {
    const { db } = getFirebaseClients();
    await deleteDoc(doc(db, 'faculty', id));
  },

  async getStudents(filters) {
    const me = await fetchProfile();
    const constraints: QueryConstraint[] = [];
    if (me.role === 'hod' || me.role === 'faculty') {
      constraints.push(where('departmentId', '==', me.departmentId));
    } else if (filters?.departmentId) {
      constraints.push(where('departmentId', '==', filters.departmentId));
    }
    if (filters?.semester) constraints.push(where('semester', '==', filters.semester));
    return listCollection<Student>('students', constraints);
  },

  async createStudent(input) {
    const { db } = getFirebaseClients();
    const me = await fetchProfile();
    const id = makeId('stu');
    const record: Student = {
      id,
      rollNumber: String(input.rollNumber || '').toUpperCase(),
      name: String(input.name || ''),
      departmentId: String(input.departmentId || me.departmentId || ''),
      branch: String(input.branch || 'CSE'),
      academicYear: String(input.academicYear || '2026-27'),
      year: Number(input.year || 1),
      semester: Number(input.semester || 1),
      section: String(input.section || 'A'),
      email: String(input.email || '').toLowerCase(),
      phone: String(input.phone || ''),
      guardianPhone: String(input.guardianPhone || ''),
      cgpa: Number(input.cgpa || 0),
      backlogs: Number(input.backlogs || 0),
      skills: String(input.skills || ''),
      status: (input.status || 'Active') as Student['status'],
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    await setDoc(doc(db, 'students', id), record);
    return record;
  },

  async updateStudent(id, input) {
    const { db } = getFirebaseClients();
    const ref = doc(db, 'students', id);
    await updateDoc(ref, { ...input, updatedAt: nowIso() });
    const snap = await getDoc(ref);
    return { id: snap.id, ...(snap.data() as Omit<Student, 'id'>) };
  },

  async deleteStudent(id) {
    const { db } = getFirebaseClients();
    await deleteDoc(doc(db, 'students', id));
  },

  async getStaffAttendance(filters) {
    const me = await fetchProfile();
    const constraints: QueryConstraint[] = [where('departmentId', '==', me.departmentId)];
    if (me.role === 'faculty') constraints.push(where('facultyUserId', '==', me.id));
    if (filters?.date) constraints.push(where('date', '==', filters.date));
    const list = await listCollection<StaffAttendance>('staffAttendance', constraints);
    return filters?.month ? list.filter((r) => r.date.startsWith(filters.month!)) : list;
  },

  async markStaffAttendanceBulk(date, records) {
    const { db } = getFirebaseClients();
    const me = await fetchProfile();
    const facultyList = await listCollection<Faculty>('faculty', [where('departmentId', '==', me.departmentId)]);
    const facMap = new Map(facultyList.map((f) => [f.id, f]));
    const batch = writeBatch(db);
    for (const r of records) {
      const fac = facMap.get(r.facultyId);
      if (!fac) throw new Error('Faculty member not found in your department.');
      const id = `${fac.id}_${date}`;
      batch.set(doc(db, 'staffAttendance', id), {
        id, facultyId: fac.id, facultyUserId: fac.userId, facultyName: fac.name,
        staffId: fac.staffId, designation: fac.designation, departmentId: fac.departmentId,
        date, status: r.status, remarks: r.remarks || '', markedBy: me.id,
        createdAt: nowIso(), updatedAt: nowIso(),
      }, { merge: true });
    }
    await batch.commit();
    return { ok: true, count: records.length, date };
  },

  async getStudentAttendance(filters) {
    const me = await fetchProfile();
    const constraints: QueryConstraint[] = [];
    if (me.role !== 'placement') constraints.push(where('departmentId', '==', me.departmentId));
    if (filters?.subjectId) constraints.push(where('subjectId', '==', filters.subjectId));
    if (filters?.date) constraints.push(where('date', '==', filters.date));
    if (filters?.status) constraints.push(where('status', '==', filters.status));
    const list = await listCollection<StudentAttendance>('studentAttendance', constraints);
    return filters?.month ? list.filter((r) => r.date.startsWith(filters.month!)) : list;
  },

  async markStudentAttendanceBulk(subjectId, date, records) {
    const { db } = getFirebaseClients();
    const me = await fetchProfile();
    const subSnap = await getDoc(doc(db, 'subjects', subjectId));
    if (!subSnap.exists()) throw new Error('Subject not found.');
    const sub = subSnap.data() as Subject;
    const students = await listCollection<Student>('students', [where('departmentId', '==', sub.departmentId)]);
    const stuMap = new Map(students.map((s) => [s.id, s]));
    const batch = writeBatch(db);
    for (const r of records) {
      const stu = stuMap.get(r.studentId);
      if (!stu) continue;
      const id = `${stu.id}_${subjectId}_${date}`;
      batch.set(doc(db, 'studentAttendance', id), {
        id, studentId: stu.id, rollNumber: stu.rollNumber, studentName: stu.name,
        subjectId, subjectCode: sub.code, subjectName: sub.name,
        departmentId: sub.departmentId, semester: stu.semester, section: stu.section,
        date, status: r.status, markedBy: me.id, createdAt: nowIso(), updatedAt: nowIso(),
      }, { merge: true });
    }
    await batch.commit();
    return { ok: true, count: records.length, date };
  },

  async getSubjects() {
    const me = await fetchProfile();
    const constraints = me.role === 'hod' || me.role === 'faculty'
      ? [where('departmentId', '==', me.departmentId)]
      : [];
    return listCollection<Subject>('subjects', constraints);
  },

  async createSubject(input) {
    const { db } = getFirebaseClients();
    const me = await fetchProfile();
    const id = makeId('sub');
    const totalUnits = Number(input.totalUnits || 5);
    const record: Subject = {
      id, code: String(input.code || '').toUpperCase(), name: String(input.name || ''),
      departmentId: String(me.departmentId || ''), semester: Number(input.semester || 1),
      credits: Number(input.credits || 3), facultyId: input.facultyId || null,
      facultyUserId: input.facultyUserId || null, totalUnits, completedUnits: 0,
      pendingUnits: totalUnits, completionPercentage: 0,
      syllabusNotes: String(input.syllabusNotes || ''), createdAt: nowIso(), updatedAt: nowIso(),
    };
    await setDoc(doc(db, 'subjects', id), record);
    return record;
  },

  async updateSyllabusProgress(subjectId, input) {
    const { db } = getFirebaseClients();
    const me = await fetchProfile();
    const ref = doc(db, 'subjects', subjectId);
    let updated: Subject | null = null;
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Subject not found.');
      const sub = snap.data() as Subject;
      const totalUnits = input.totalUnits ?? sub.totalUnits;
      const completedUnits = input.completedUnits;
      if (completedUnits < 0 || completedUnits > totalUnits) {
        throw new Error(`Completed units must be between 0 and ${totalUnits}.`);
      }
      const pendingUnits = totalUnits - completedUnits;
      const completionPercentage = Math.round((completedUnits / totalUnits) * 100);
      updated = {
        ...sub, id: snap.id, totalUnits, completedUnits, pendingUnits, completionPercentage,
        syllabusNotes: input.syllabusNotes ?? sub.syllabusNotes, updatedAt: nowIso(),
      };
      tx.update(ref, {
        completedUnits, pendingUnits, completionPercentage, updatedAt: nowIso(),
      });
      const repId = makeId('syl');
      tx.set(doc(db, 'syllabusReports', repId), {
        id: repId, subjectId, subjectCode: sub.code, subjectName: sub.name,
        departmentId: sub.departmentId, facultyId: sub.facultyId, facultyUserId: me.id,
        submittedByName: me.name, totalUnits, completedUnits, pendingUnits, completionPercentage,
        topicSummary: input.topicSummary || input.syllabusNotes || `Updated progress to ${completionPercentage}%`,
        reportDate: input.reportDate || nowIso().slice(0, 10),
        submittedBy: me.id, createdAt: nowIso(),
      });
    });
    return updated!;
  },

  async getSyllabusReports() {
    const me = await fetchProfile();
    return listCollection<SyllabusReport>('syllabusReports', [where('departmentId', '==', me.departmentId)]);
  },

  async getFeeRecords(filters) {
    const me = await fetchProfile();
    const constraints: QueryConstraint[] = [];
    if (me.role === 'hod') constraints.push(where('departmentId', '==', me.departmentId));
    else if (filters?.departmentId) constraints.push(where('departmentId', '==', filters.departmentId));
    if (filters?.paymentStatus) constraints.push(where('paymentStatus', '==', filters.paymentStatus));
    return listCollection<FeeRecord>('feeRecords', constraints);
  },

  async createFeeRecord(input) {
    const { db } = getFirebaseClients();
    const stuSnap = await getDoc(doc(db, 'students', input.studentId));
    if (!stuSnap.exists()) throw new Error('Student not found.');
    const stu = stuSnap.data() as Student;
    const id = makeId('fee');
    const record: FeeRecord = {
      id, studentId: stu.id, rollNumber: stu.rollNumber, studentName: stu.name,
      departmentId: stu.departmentId, departmentCode: stu.branch,
      academicYear: input.academicYear, semester: input.semester,
      totalFee: input.totalFee, paidAmount: 0, pendingAmount: input.totalFee,
      dueDate: input.dueDate, paymentStatus: 'Unpaid', lastVerifiedTransactionId: null,
      createdAt: nowIso(), updatedAt: nowIso(),
    };
    await setDoc(doc(db, 'feeRecords', id), record);
    return record;
  },

  async updateFeeRecord(id, input) {
    const { db } = getFirebaseClients();
    const ref = doc(db, 'feeRecords', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Fee record not found.');
    const cur = snap.data() as FeeRecord;
    const totalFee = input.totalFee ?? cur.totalFee;
    const pendingAmount = Math.max(0, totalFee - cur.paidAmount);
    const paymentStatus = cur.paidAmount === 0 ? 'Unpaid' : pendingAmount === 0 ? 'Paid' : 'Partial';
    await updateDoc(ref, {
      totalFee, dueDate: input.dueDate ?? cur.dueDate, pendingAmount, paymentStatus, updatedAt: nowIso(),
    });
    return { ...cur, id, totalFee, pendingAmount, paymentStatus, dueDate: input.dueDate ?? cur.dueDate };
  },

  async getFeeTransactions(feeRecordId) {
    const me = await fetchProfile();
    const constraints: QueryConstraint[] = [];
    if (me.role === 'hod') constraints.push(where('departmentId', '==', me.departmentId));
    if (feeRecordId) constraints.push(where('feeRecordId', '==', feeRecordId));
    return listCollection<FeeTransaction>('feeTransactions', constraints);
  },

  async recordVerifiedPayment(feeRecordId, input) {
    if (!input.verified) throw new Error('Payment must be explicitly verified before recording.');
    const { db } = getFirebaseClients();
    const me = await fetchProfile();
    const feeRef = doc(db, 'feeRecords', feeRecordId);
    const txId = makeId('tx');
    const txRef = doc(db, 'feeTransactions', txId);

    let createdTx: FeeTransaction | null = null;
    let updatedFee: FeeRecord | null = null;
    await runTransaction(db, async (tx) => {
      const feeSnap = await tx.get(feeRef);
      if (!feeSnap.exists()) throw new Error('Fee record not found.');
      const fee = feeSnap.data() as FeeRecord;
      if (input.amount <= 0 || input.amount > fee.pendingAmount) {
        throw new Error(`Amount must be between 1 and ₹${fee.pendingAmount}.`);
      }
      const paidAt = input.paidAt ? `${input.paidAt}T12:00:00.000Z` : nowIso();
      createdTx = {
        id: txId, feeRecordId, studentId: fee.studentId, rollNumber: fee.rollNumber,
        studentName: fee.studentName, departmentId: fee.departmentId,
        departmentCode: fee.departmentCode, amount: input.amount,
        paymentMethod: input.paymentMethod, transactionRef: input.transactionRef.toUpperCase(),
        receiptNumber: `RCP-${new Date().getFullYear()}-${txId.slice(-5).toUpperCase()}`,
        verified: true, verifiedBy: me.id, verifiedByName: me.name,
        notes: input.notes || '', paidAt, createdAt: nowIso(),
      };
      const paidAmount = fee.paidAmount + input.amount;
      const pendingAmount = Math.max(0, fee.totalFee - paidAmount);
      const paymentStatus = pendingAmount === 0 ? 'Paid' : 'Partial';
      updatedFee = {
        ...fee, id: feeRecordId, paidAmount, pendingAmount, paymentStatus,
        lastVerifiedTransactionId: txId, updatedAt: nowIso(),
      };
      tx.set(txRef, createdTx);
      tx.update(feeRef, {
        paidAmount, pendingAmount, paymentStatus,
        lastVerifiedTransactionId: txId, updatedAt: nowIso(),
      });
    });
    return { transaction: createdTx!, feeRecord: updatedFee! };
  },

  getCompanies: () => listCollection<Company>('companies'),
  async createCompany(input) {
    const { db } = getFirebaseClients();
    const id = makeId('cmp');
    const record = { id, ...input, createdAt: nowIso(), updatedAt: nowIso() } as Company;
    await setDoc(doc(db, 'companies', id), record);
    return record;
  },
  async updateCompany(id, input) {
    const { db } = getFirebaseClients();
    await updateDoc(doc(db, 'companies', id), { ...input, updatedAt: nowIso() });
    const snap = await getDoc(doc(db, 'companies', id));
    return { id: snap.id, ...(snap.data() as Omit<Company, 'id'>) };
  },
  async deleteCompany(id) {
    const { db } = getFirebaseClients();
    await deleteDoc(doc(db, 'companies', id));
  },

  getJobNotifications: () => listCollection<JobNotification>('jobNotifications'),
  async createJobNotification(input) {
    const { db } = getFirebaseClients();
    const me = await fetchProfile();
    const id = makeId('job');
    const record = { id, ...input, createdBy: me.id, createdAt: nowIso(), updatedAt: nowIso() } as JobNotification;
    await setDoc(doc(db, 'jobNotifications', id), record);
    return record;
  },
  async updateJobNotification(id, input) {
    const { db } = getFirebaseClients();
    await updateDoc(doc(db, 'jobNotifications', id), { ...input, updatedAt: nowIso() });
    const snap = await getDoc(doc(db, 'jobNotifications', id));
    return { id: snap.id, ...(snap.data() as Omit<JobNotification, 'id'>) };
  },
  async deleteJobNotification(id) {
    const { db } = getFirebaseClients();
    await deleteDoc(doc(db, 'jobNotifications', id));
  },

  async getJobApplications(filters) {
    const me = await fetchProfile();
    const constraints: QueryConstraint[] = [];
    if (me.role === 'hod') constraints.push(where('departmentId', '==', me.departmentId));
    if (filters?.notificationId) constraints.push(where('notificationId', '==', filters.notificationId));
    if (filters?.status) constraints.push(where('status', '==', filters.status));
    return listCollection<JobApplication>('jobApplications', constraints);
  },

  async registerStudentForJob(input) {
    const { db } = getFirebaseClients();
    const jobSnap = await getDoc(doc(db, 'jobNotifications', input.notificationId));
    const stuSnap = await getDoc(doc(db, 'students', input.studentId));
    if (!jobSnap.exists() || !stuSnap.exists()) throw new Error('Job or student not found.');
    const job = jobSnap.data() as JobNotification;
    const stu = stuSnap.data() as Student;
    if (stu.cgpa < job.minCgpa || stu.backlogs > job.maxBacklogs || !job.eligibleDepartments.includes(stu.departmentId)) {
      throw new Error('Student does not meet eligibility criteria for this job drive.');
    }
    const id = `${job.id}_${stu.id}`;
    const record: JobApplication = {
      id, notificationId: job.id, companyId: job.companyId, companyName: job.companyName,
      jobRole: job.jobRole, studentId: stu.id, rollNumber: stu.rollNumber, studentName: stu.name,
      departmentId: stu.departmentId, departmentCode: stu.branch, cgpa: stu.cgpa,
      status: 'Registered', remarks: input.remarks || '', appliedAt: nowIso(), updatedAt: nowIso(),
    };
    await setDoc(doc(db, 'jobApplications', id), record);
    return record;
  },

  async updateApplicationStatus(id, status, remarks) {
    const { db } = getFirebaseClients();
    const ref = doc(db, 'jobApplications', id);
    await updateDoc(ref, { status, ...(remarks !== undefined ? { remarks } : {}), updatedAt: nowIso() });
    const snap = await getDoc(ref);
    return { id: snap.id, ...(snap.data() as Omit<JobApplication, 'id'>) };
  },

  async deleteJobApplication(id) {
    const { db } = getFirebaseClients();
    await deleteDoc(doc(db, 'jobApplications', id));
  },

  getAnnouncements: () => listCollection<Announcement>('announcements'),
  async createAnnouncement(input) {
    const { db } = getFirebaseClients();
    const me = await fetchProfile();
    const id = makeId('ann');
    const record = {
      id, ...input, published: input.published ?? true,
      createdBy: me.id, createdByName: me.name, createdAt: nowIso(), updatedAt: nowIso(),
    } as Announcement;
    await setDoc(doc(db, 'announcements', id), record);
    return record;
  },
  async updateAnnouncement(id, input) {
    const { db } = getFirebaseClients();
    await updateDoc(doc(db, 'announcements', id), { ...input, updatedAt: nowIso() });
    const snap = await getDoc(doc(db, 'announcements', id));
    return { id: snap.id, ...(snap.data() as Omit<Announcement, 'id'>) };
  },
  async deleteAnnouncement(id) {
    const { db } = getFirebaseClients();
    await deleteDoc(doc(db, 'announcements', id));
  },

  async getHodAnalytics(): Promise<HodAnalytics> {
    const [students, faculty, staffAtt, stuAtt, subjects, apps] = await Promise.all([
      this.getStudents(), this.getFaculty(), this.getStaffAttendance(),
      this.getStudentAttendance(), this.getSubjects(), this.getJobApplications({ status: 'Selected' }),
    ]);
    const staffPresent = staffAtt.filter((r) => r.status === 'Present').length;
    const stuPresent = stuAtt.filter((r) => r.status === 'Present').length;
    const avgSyllabus = subjects.length
      ? Math.round(subjects.reduce((s, r) => s + r.completionPercentage, 0) / subjects.length)
      : 0;
    const byDate = new Map<string, { present: number; absent: number }>();
    for (const r of stuAtt) {
      const cur = byDate.get(r.date) || { present: 0, absent: 0 };
      if (r.status === 'Present') cur.present += 1; else cur.absent += 1;
      byDate.set(r.date, cur);
    }
    return {
      totalStudents: students.length,
      totalFaculty: faculty.length,
      staffAttendancePct: staffAtt.length ? Math.round((staffPresent / staffAtt.length) * 100) : 0,
      studentAttendancePct: stuAtt.length ? Math.round((stuPresent / stuAtt.length) * 100) : 0,
      avgSyllabusCompletion: avgSyllabus,
      placementSelected: new Set(apps.map((a) => a.studentId)).size,
      subjectPerformance: subjects.map((sub) => {
        const rows = stuAtt.filter((r) => r.subjectId === sub.id);
        const pres = rows.filter((r) => r.status === 'Present').length;
        return {
          code: sub.code, name: sub.name, syllabusCompletion: sub.completionPercentage,
          attendancePct: rows.length ? Math.round((pres / rows.length) * 100) : 0,
        };
      }),
      dailyStudentTrend: Array.from(byDate.entries()).sort(([a], [b]) => a.localeCompare(b)).slice(-14).map(([date, v]) => ({
        date: date.slice(5), present: v.present, absent: v.absent,
        percentage: Math.round((v.present / (v.present + v.absent)) * 100),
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
    const leaves = att.filter((r) => r.status === 'Leave').length;
    return {
      assignedSubjectsCount: subjects.length,
      avgSyllabusCompletion: subjects.length ? Math.round(subjects.reduce((s, r) => s + r.completionPercentage, 0) / subjects.length) : 0,
      myAttendancePct: att.length ? Math.round((present / att.length) * 100) : 0,
      myTotalDays: att.length, myPresentDays: present, myLeaves: leaves,
      departmentStudents: students.length, subjects, recentReports: reports.slice(0, 5),
    };
  },

  async getAoAnalytics(): Promise<AoAnalytics> {
    const [fees, txs, depts] = await Promise.all([
      this.getFeeRecords(), this.getFeeTransactions(), this.getDepartments(),
    ]);
    const totalFees = fees.reduce((s, f) => s + f.totalFee, 0);
    const totalCollected = fees.reduce((s, f) => s + f.paidAmount, 0);
    const totalPending = fees.reduce((s, f) => s + f.pendingAmount, 0);
    return {
      totalFees, totalCollected, totalPending, totalRecords: fees.length,
      paidCount: fees.filter((f) => f.paymentStatus === 'Paid').length,
      partialCount: fees.filter((f) => f.paymentStatus === 'Partial').length,
      unpaidCount: fees.filter((f) => f.paymentStatus === 'Unpaid').length,
      collectionRate: totalFees ? Math.round((totalCollected / totalFees) * 100) : 0,
      totalTransactions: txs.length,
      deptBreakdown: depts.map((d) => {
        const df = fees.filter((f) => f.departmentId === d.id);
        return {
          department: d.code,
          totalFees: df.reduce((s, f) => s + f.totalFee, 0),
          collected: df.reduce((s, f) => s + f.paidAmount, 0),
          pending: df.reduce((s, f) => s + f.pendingAmount, 0),
        };
      }),
      methodBreakdown: Object.entries(
        txs.reduce<Record<string, { count: number; amount: number }>>((acc, t) => {
          acc[t.paymentMethod] = acc[t.paymentMethod] || { count: 0, amount: 0 };
          acc[t.paymentMethod].count += 1;
          acc[t.paymentMethod].amount += t.amount;
          return acc;
        }, {}),
      ).map(([paymentMethod, v]) => ({ paymentMethod, ...v })),
    };
  },

  async getPlacementAnalytics(): Promise<PlacementAnalytics> {
    const [companies, jobs, apps, anns] = await Promise.all([
      this.getCompanies(), this.getJobNotifications(), this.getJobApplications(), this.getAnnouncements(),
    ]);
    return {
      totalCompanies: companies.length,
      totalJobs: jobs.length,
      activeJobs: jobs.filter((j) => j.status === 'Published').length,
      totalRegistrations: apps.length,
      shortlisted: apps.filter((a) => a.status === 'Shortlisted').length,
      selected: apps.filter((a) => a.status === 'Selected').length,
      rejected: apps.filter((a) => a.status === 'Rejected').length,
      pendingReview: apps.filter((a) => a.status === 'Registered').length,
      activeAnnouncements: anns.filter((a) => a.published).length,
      byCompany: Object.entries(
        apps.reduce<Record<string, { registered: number; shortlisted: number; selected: number }>>((acc, a) => {
          acc[a.companyName] = acc[a.companyName] || { registered: 0, shortlisted: 0, selected: 0 };
          acc[a.companyName].registered += 1;
          if (a.status === 'Shortlisted') acc[a.companyName].shortlisted += 1;
          if (a.status === 'Selected') acc[a.companyName].selected += 1;
          return acc;
        }, {}),
      ).map(([companyName, v]) => ({ companyName, ...v })),
    };
  },
};
