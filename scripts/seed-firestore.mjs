/**
 * Firebase Admin / Cloud Firestore seed script.
 * Requires GOOGLE_APPLICATION_CREDENTIALS pointing to your Firebase service account JSON
 * (or FIRESTORE_EMULATOR_HOST + FIREBASE_AUTH_EMULATOR_HOST for the local emulator).
 *
 * Usage:
 *   npm install -D firebase-admin
 *   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json npm run seed:firestore
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let admin;
try {
  admin = require('firebase-admin');
} catch {
  console.error('firebase-admin is not installed. Run: npm install -D firebase-admin');
  process.exit(1);
}

if (!admin.apps.length) {
  admin.initializeApp({
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT,
  });
}

const db = admin.firestore();
const auth = admin.auth();
const now = new Date().toISOString();

async function ensureAuthUser({ uid, email, password, displayName, role, departmentId, title, phone, initials }) {
  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(email);
  } catch {
    userRecord = await auth.createUser({ uid, email, password, displayName });
  }
  await auth.setCustomUserClaims(userRecord.uid, { role, departmentId });
  await db.collection('users').doc(userRecord.uid).set({
    id: userRecord.uid,
    email,
    name: displayName,
    role,
    departmentId,
    title,
    phone,
    avatarInitials: initials,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  }, { merge: true });
  return userRecord.uid;
}

async function main() {
  await db.collection('departments').doc('dept_cse').set({
    id: 'dept_cse', code: 'CSE', name: 'Computer Science & Engineering',
    hodName: 'Dr. Rajeshwar Rao', createdAt: now, updatedAt: now,
  }, { merge: true });
  await db.collection('departments').doc('dept_ece').set({
    id: 'dept_ece', code: 'ECE', name: 'Electronics & Communication Engineering',
    hodName: 'Dr. Sunita Kulkarni', createdAt: now, updatedAt: now,
  }, { merge: true });

  const pass = process.env.SEED_DEFAULT_PASSWORD || 'Campus@2026';
  const hodUid = await ensureAuthUser({
    uid: 'usr_hod_cse', email: 'hod.cse@sicms.edu', password: pass,
    displayName: 'Dr. Rajeshwar Rao', role: 'hod', departmentId: 'dept_cse',
    title: 'Head of Department - CSE', phone: '+91 98480 11001', initials: 'RR',
  });
  const facUid = await ensureAuthUser({
    uid: 'usr_fac_cse1', email: 'faculty.cse@sicms.edu', password: pass,
    displayName: 'Prof. Ananya Sharma', role: 'faculty', departmentId: 'dept_cse',
    title: 'Associate Professor - CSE', phone: '+91 98480 11002', initials: 'AS',
  });
  const aoUid = await ensureAuthUser({
    uid: 'usr_ao', email: 'ao@sicms.edu', password: pass,
    displayName: 'Mr. Venkatesh Nair', role: 'ao', departmentId: null,
    title: 'Administrative Officer', phone: '+91 98480 11003', initials: 'VN',
  });
  const placementUid = await ensureAuthUser({
    uid: 'usr_placement', email: 'placement@sicms.edu', password: pass,
    displayName: 'Ms. Priya Menon', role: 'placement', departmentId: null,
    title: 'Placement & Training Officer', phone: '+91 98480 11004', initials: 'PM',
  });

  await db.collection('faculty').doc('fac_1').set({
    id: 'fac_1', staffId: 'CSE-F001', userId: hodUid, name: 'Dr. Rajeshwar Rao',
    departmentId: 'dept_cse', designation: 'Professor & HOD', email: 'hod.cse@sicms.edu',
    phone: '+91 98480 11001', employmentType: 'Permanent', joiningDate: '2014-07-10',
    qualification: 'Ph.D. (CSE)', specialization: 'Distributed Systems', status: 'Active',
    createdAt: now, updatedAt: now,
  }, { merge: true });

  await db.collection('faculty').doc('fac_2').set({
    id: 'fac_2', staffId: 'CSE-F002', userId: facUid, name: 'Prof. Ananya Sharma',
    departmentId: 'dept_cse', designation: 'Associate Professor', email: 'faculty.cse@sicms.edu',
    phone: '+91 98480 11002', employmentType: 'Permanent', joiningDate: '2018-06-15',
    qualification: 'M.Tech (AI)', specialization: 'Machine Learning & DBMS', status: 'Active',
    createdAt: now, updatedAt: now,
  }, { merge: true });

  await db.collection('students').doc('stu_1').set({
    id: 'stu_1', rollNumber: '22CSE001', name: 'Aarav Mehta', departmentId: 'dept_cse',
    branch: 'CSE', academicYear: '2026-27', year: 4, semester: 7, section: 'A',
    email: 'aarav.m@student.sicms.edu', phone: '+91 90001 10001', guardianPhone: '+91 90002 10001',
    cgpa: 9.1, backlogs: 0, skills: 'React, TypeScript, Node.js, SQL', status: 'Active',
    createdAt: now, updatedAt: now,
  }, { merge: true });

  await db.collection('subjects').doc('sub_1').set({
    id: 'sub_1', code: 'CS701', name: 'Database Management Systems', departmentId: 'dept_cse',
    semester: 7, credits: 4, facultyId: 'fac_2', facultyUserId: facUid,
    totalUnits: 5, completedUnits: 4, pendingUnits: 1, completionPercentage: 80,
    syllabusNotes: 'Normalization, Indexing, Transactions covered.', createdAt: now, updatedAt: now,
  }, { merge: true });

  await db.collection('feeRecords').doc('fee_1').set({
    id: 'fee_1', studentId: 'stu_1', rollNumber: '22CSE001', studentName: 'Aarav Mehta',
    departmentId: 'dept_cse', academicYear: '2026-27', semester: 7,
    totalFee: 95000, paidAmount: 0, pendingAmount: 95000,
    dueDate: '2027-01-15', paymentStatus: 'Unpaid', lastVerifiedTransactionId: null,
    createdAt: now, updatedAt: now,
  }, { merge: true });

  await db.collection('announcements').doc('ann_1').set({
    id: 'ann_1', title: 'SICMS Cloud Firestore Ready',
    message: 'All four portals are now connected to your Firebase project.',
    category: 'General', priority: 'Normal', targetRoles: ['hod', 'faculty', 'ao', 'placement'],
    expiryDate: '2027-06-30', published: true,
    createdBy: hodUid, createdByName: 'Dr. Rajeshwar Rao', createdAt: now, updatedAt: now,
  }, { merge: true });

  console.log('Seeded Firestore users:', { hodUid, facUid, aoUid, placementUid });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
