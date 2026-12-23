import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.mjs';

const DEFAULT_DB_PATH = process.env.SQLITE_DB_PATH || path.resolve(process.cwd(), 'data', 'college.db');

export function openDatabase(dbPath = DEFAULT_DB_PATH) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  initSchema(db);
  seedDatabaseIfEmpty(db);
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      hodName TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      passwordHash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('hod', 'faculty', 'ao', 'placement')),
      departmentId TEXT,
      title TEXT NOT NULL,
      phone TEXT NOT NULL,
      avatarInitials TEXT NOT NULL,
      isActive INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (departmentId) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      expiresAt TEXT NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS passwordResets (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      tokenHash TEXT NOT NULL UNIQUE,
      expiresAt TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS faculty (
      id TEXT PRIMARY KEY,
      staffId TEXT NOT NULL UNIQUE,
      userId TEXT,
      name TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      designation TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      employmentType TEXT NOT NULL CHECK(employmentType IN ('Permanent', 'Contract', 'Visiting')),
      joiningDate TEXT NOT NULL,
      qualification TEXT NOT NULL,
      specialization TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'On Leave', 'Inactive')),
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (departmentId) REFERENCES departments(id),
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      rollNumber TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      branch TEXT NOT NULL,
      academicYear TEXT NOT NULL,
      year INTEGER NOT NULL CHECK(year BETWEEN 1 AND 4),
      semester INTEGER NOT NULL CHECK(semester BETWEEN 1 AND 8),
      section TEXT NOT NULL DEFAULT 'A',
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      guardianPhone TEXT NOT NULL,
      cgpa REAL NOT NULL DEFAULT 0 CHECK(cgpa BETWEEN 0 AND 10),
      backlogs INTEGER NOT NULL DEFAULT 0 CHECK(backlogs >= 0),
      skills TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Detained', 'Graduated')),
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (departmentId) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      semester INTEGER NOT NULL CHECK(semester BETWEEN 1 AND 8),
      credits INTEGER NOT NULL CHECK(credits BETWEEN 1 AND 6),
      facultyId TEXT,
      facultyUserId TEXT,
      totalUnits INTEGER NOT NULL CHECK(totalUnits > 0),
      completedUnits INTEGER NOT NULL DEFAULT 0 CHECK(completedUnits >= 0),
      pendingUnits INTEGER NOT NULL DEFAULT 0 CHECK(pendingUnits >= 0),
      completionPercentage REAL NOT NULL DEFAULT 0,
      syllabusNotes TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (departmentId) REFERENCES departments(id),
      FOREIGN KEY (facultyId) REFERENCES faculty(id)
    );

    CREATE TABLE IF NOT EXISTS staffAttendance (
      id TEXT PRIMARY KEY,
      facultyId TEXT NOT NULL,
      facultyUserId TEXT,
      departmentId TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Present', 'Absent', 'Leave')),
      remarks TEXT NOT NULL DEFAULT '',
      markedBy TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(facultyId, date),
      FOREIGN KEY (facultyId) REFERENCES faculty(id) ON DELETE CASCADE,
      FOREIGN KEY (departmentId) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS studentAttendance (
      id TEXT PRIMARY KEY,
      studentId TEXT NOT NULL,
      subjectId TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      semester INTEGER NOT NULL,
      section TEXT NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Present', 'Absent')),
      markedBy TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(studentId, subjectId, date),
      FOREIGN KEY (studentId) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (subjectId) REFERENCES subjects(id) ON DELETE CASCADE,
      FOREIGN KEY (departmentId) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS syllabusReports (
      id TEXT PRIMARY KEY,
      subjectId TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      facultyId TEXT,
      facultyUserId TEXT,
      totalUnits INTEGER NOT NULL CHECK(totalUnits > 0),
      completedUnits INTEGER NOT NULL CHECK(completedUnits >= 0),
      pendingUnits INTEGER NOT NULL CHECK(pendingUnits >= 0),
      completionPercentage REAL NOT NULL,
      topicSummary TEXT NOT NULL,
      reportDate TEXT NOT NULL,
      submittedBy TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (subjectId) REFERENCES subjects(id) ON DELETE CASCADE,
      FOREIGN KEY (departmentId) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS feeRecords (
      id TEXT PRIMARY KEY,
      studentId TEXT NOT NULL,
      rollNumber TEXT NOT NULL,
      studentName TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      academicYear TEXT NOT NULL,
      semester INTEGER NOT NULL,
      totalFee REAL NOT NULL CHECK(totalFee > 0),
      paidAmount REAL NOT NULL DEFAULT 0 CHECK(paidAmount >= 0),
      pendingAmount REAL NOT NULL CHECK(pendingAmount >= 0),
      dueDate TEXT NOT NULL,
      paymentStatus TEXT NOT NULL CHECK(paymentStatus IN ('Paid', 'Partial', 'Unpaid')),
      lastVerifiedTransactionId TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(studentId, academicYear, semester),
      FOREIGN KEY (studentId) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (departmentId) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS feeTransactions (
      id TEXT PRIMARY KEY,
      feeRecordId TEXT NOT NULL,
      studentId TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      amount REAL NOT NULL CHECK(amount > 0),
      paymentMethod TEXT NOT NULL CHECK(paymentMethod IN ('UPI', 'NEFT/RTGS', 'Card', 'Demand Draft', 'Cash Receipt')),
      transactionRef TEXT NOT NULL UNIQUE,
      receiptNumber TEXT NOT NULL UNIQUE,
      verified INTEGER NOT NULL DEFAULT 1 CHECK(verified = 1),
      verifiedBy TEXT NOT NULL,
      verifiedByName TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      paidAt TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (feeRecordId) REFERENCES feeRecords(id),
      FOREIGN KEY (studentId) REFERENCES students(id),
      FOREIGN KEY (departmentId) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      industry TEXT NOT NULL,
      website TEXT NOT NULL DEFAULT '',
      hrName TEXT NOT NULL,
      hrEmail TEXT NOT NULL,
      hrPhone TEXT NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS jobNotifications (
      id TEXT PRIMARY KEY,
      companyId TEXT NOT NULL,
      companyName TEXT NOT NULL,
      jobRole TEXT NOT NULL,
      description TEXT NOT NULL,
      eligibilityCriteria TEXT NOT NULL,
      minCgpa REAL NOT NULL DEFAULT 0 CHECK(minCgpa BETWEEN 0 AND 10),
      maxBacklogs INTEGER NOT NULL DEFAULT 0 CHECK(maxBacklogs >= 0),
      eligibleDepartments TEXT NOT NULL,
      requiredSkills TEXT NOT NULL,
      salaryPackage TEXT NOT NULL,
      jobLocation TEXT NOT NULL,
      applicationDeadline TEXT NOT NULL,
      expiryDate TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Published' CHECK(status IN ('Draft', 'Published', 'Closed')),
      createdBy TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      FOREIGN KEY (companyId) REFERENCES companies(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS jobApplications (
      id TEXT PRIMARY KEY,
      notificationId TEXT NOT NULL,
      companyId TEXT NOT NULL,
      companyName TEXT NOT NULL,
      jobRole TEXT NOT NULL,
      studentId TEXT NOT NULL,
      rollNumber TEXT NOT NULL,
      studentName TEXT NOT NULL,
      departmentId TEXT NOT NULL,
      cgpa REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Registered' CHECK(status IN ('Registered', 'Shortlisted', 'Selected', 'Rejected')),
      remarks TEXT NOT NULL DEFAULT '',
      appliedAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(notificationId, studentId),
      FOREIGN KEY (notificationId) REFERENCES jobNotifications(id) ON DELETE CASCADE,
      FOREIGN KEY (studentId) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (departmentId) REFERENCES departments(id)
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('Placement', 'Academic', 'Fee', 'Urgent', 'General')),
      priority TEXT NOT NULL CHECK(priority IN ('Normal', 'High', 'Critical')),
      targetRoles TEXT NOT NULL,
      expiryDate TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 1,
      createdBy TEXT NOT NULL,
      createdByName TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auditLogs (
      id TEXT PRIMARY KEY,
      entityType TEXT NOT NULL,
      entityId TEXT NOT NULL,
      action TEXT NOT NULL,
      summary TEXT NOT NULL,
      actorId TEXT NOT NULL,
      actorName TEXT NOT NULL,
      actorRole TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
  `);
}

function isoDateDaysAgo(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function isoDateDaysAhead(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function seedDatabaseIfEmpty(db) {
  const existing = db.prepare('SELECT COUNT(*) as c FROM departments').get();
  if (existing.c > 0) return;

  const now = new Date().toISOString();
  const defaultPassHash = hashPassword('Campus@2026');

  db.exec('BEGIN');
  try {
    // 1. Departments
    const insertDept = db.prepare(
      `INSERT INTO departments (id, code, name, hodName, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)`
    );
    insertDept.run('dept_cse', 'CSE', 'Computer Science & Engineering', 'Dr. Rajeshwar Rao', now, now);
    insertDept.run('dept_ece', 'ECE', 'Electronics & Communication Engineering', 'Dr. Sunita Kulkarni', now, now);

    // 2. Users (4 role logins + extra faculty login)
    const insertUser = db.prepare(
      `INSERT INTO users (id, email, passwordHash, name, role, departmentId, title, phone, avatarInitials, isActive, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    );
    insertUser.run('usr_hod_cse', 'hod.cse@sicms.edu', defaultPassHash, 'Dr. Rajeshwar Rao', 'hod', 'dept_cse', 'Head of Department - CSE', '+91 98480 11001', 'RR', now, now);
    insertUser.run('usr_fac_cse1', 'faculty.cse@sicms.edu', defaultPassHash, 'Prof. Ananya Sharma', 'faculty', 'dept_cse', 'Associate Professor - CSE', '+91 98480 11002', 'AS', now, now);
    insertUser.run('usr_ao', 'ao@sicms.edu', defaultPassHash, 'Mr. Venkatesh Nair', 'ao', null, 'Administrative Officer', '+91 98480 11003', 'VN', now, now);
    insertUser.run('usr_placement', 'placement@sicms.edu', defaultPassHash, 'Ms. Priya Menon', 'placement', null, 'Placement & Training Officer', '+91 98480 11004', 'PM', now, now);
    insertUser.run('usr_fac_cse2', 'karthik.v@sicms.edu', defaultPassHash, 'Dr. Karthik Varma', 'faculty', 'dept_cse', 'Assistant Professor - CSE', '+91 98480 11005', 'KV', now, now);

    // 3. Faculty
    const insertFac = db.prepare(
      `INSERT INTO faculty (id, staffId, userId, name, departmentId, designation, email, phone, employmentType, joiningDate, qualification, specialization, status, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const facultyRows = [
      ['fac_1', 'CSE-F001', 'usr_hod_cse', 'Dr. Rajeshwar Rao', 'dept_cse', 'Professor & HOD', 'hod.cse@sicms.edu', '+91 98480 11001', 'Permanent', '2014-07-10', 'Ph.D. (CSE)', 'Distributed Systems', 'Active'],
      ['fac_2', 'CSE-F002', 'usr_fac_cse1', 'Prof. Ananya Sharma', 'dept_cse', 'Associate Professor', 'faculty.cse@sicms.edu', '+91 98480 11002', 'Permanent', '2018-06-15', 'M.Tech (AI)', 'Machine Learning & DBMS', 'Active'],
      ['fac_3', 'CSE-F003', 'usr_fac_cse2', 'Dr. Karthik Varma', 'dept_cse', 'Assistant Professor', 'karthik.v@sicms.edu', '+91 98480 11005', 'Permanent', '2020-01-20', 'Ph.D. (Security)', 'Computer Networks & Security', 'Active'],
      ['fac_4', 'CSE-F004', null, 'Ms. Deepika Reddy', 'dept_cse', 'Assistant Professor', 'deepika.r@sicms.edu', '+91 98480 11006', 'Contract', '2023-08-01', 'M.Tech (SE)', 'Software Engineering', 'Active'],
      ['fac_5', 'CSE-F005', null, 'Mr. Siddharth Joshi', 'dept_cse', 'Assistant Professor', 'siddharth.j@sicms.edu', '+91 98480 11007', 'Permanent', '2021-07-12', 'M.Tech (Systems)', 'Operating Systems', 'Active'],
      ['fac_6', 'ECE-F001', null, 'Dr. Sunita Kulkarni', 'dept_ece', 'Professor & HOD', 'hod.ece@sicms.edu', '+91 98480 22001', 'Permanent', '2015-08-01', 'Ph.D. (VLSI)', 'VLSI Design', 'Active'],
      ['fac_7', 'ECE-F002', null, 'Prof. Arvind Patel', 'dept_ece', 'Associate Professor', 'arvind.p@sicms.edu', '+91 98480 22002', 'Permanent', '2019-06-18', 'M.Tech (DSP)', 'Signal Processing', 'Active'],
    ];
    for (const f of facultyRows) {
      insertFac.run(...f, now, now);
    }

    // 4. Students
    const insertStudent = db.prepare(
      `INSERT INTO students (id, rollNumber, name, departmentId, branch, academicYear, year, semester, section, email, phone, guardianPhone, cgpa, backlogs, skills, status, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const studentsRows = [
      ['stu_1', '22CSE001', 'Aarav Mehta', 'dept_cse', 'CSE', '2026-27', 4, 7, 'A', 'aarav.m@student.sicms.edu', '+91 90001 10001', '+91 90002 10001', 9.1, 0, 'React, TypeScript, Node.js, SQL', 'Active'],
      ['stu_2', '22CSE002', 'Diya Iyer', 'dept_cse', 'CSE', '2026-27', 4, 7, 'A', 'diya.i@student.sicms.edu', '+91 90001 10002', '+91 90002 10002', 8.85, 0, 'Python, Machine Learning, TensorFlow, SQL', 'Active'],
      ['stu_3', '22CSE003', 'Rohan Kapoor', 'dept_cse', 'CSE', '2026-27', 4, 7, 'A', 'rohan.k@student.sicms.edu', '+91 90001 10003', '+91 90002 10003', 7.9, 0, 'Java, Spring Boot, AWS, Docker', 'Active'],
      ['stu_4', '22CSE004', 'Sneha Krishnan', 'dept_cse', 'CSE', '2026-27', 4, 7, 'A', 'sneha.k@student.sicms.edu', '+91 90001 10004', '+91 90002 10004', 8.6, 0, 'C++, DSA, System Design, React', 'Active'],
      ['stu_5', '22CSE005', 'Vikram Desai', 'dept_cse', 'CSE', '2026-27', 4, 7, 'A', 'vikram.d@student.sicms.edu', '+91 90001 10005', '+91 90002 10005', 6.4, 2, 'HTML, CSS, JavaScript', 'Active'],
      ['stu_6', '22CSE006', 'Neha Bansal', 'dept_cse', 'CSE', '2026-27', 4, 7, 'A', 'neha.b@student.sicms.edu', '+91 90001 10006', '+91 90002 10006', 9.3, 0, 'Python, Data Engineering, Spark, GCP', 'Active'],
      ['stu_7', '23CSE001', 'Arjun Nair', 'dept_cse', 'CSE', '2026-27', 3, 5, 'A', 'arjun.n@student.sicms.edu', '+91 90001 10007', '+91 90002 10007', 8.2, 0, 'Java, Android, Firebase, Kotlin', 'Active'],
      ['stu_8', '23CSE002', 'Meera Rao', 'dept_cse', 'CSE', '2026-27', 3, 5, 'A', 'meera.r@student.sicms.edu', '+91 90001 10008', '+91 90002 10008', 7.5, 0, 'React, Tailwind, MongoDB', 'Active'],
      ['stu_9', '22ECE001', 'Kiran Kumar', 'dept_ece', 'ECE', '2026-27', 4, 7, 'A', 'kiran.k@student.sicms.edu', '+91 90001 20001', '+91 90002 20001', 8.4, 0, 'Embedded C, Verilog, IoT, Python', 'Active'],
      ['stu_10', '22ECE002', 'Pooja Verma', 'dept_ece', 'ECE', '2026-27', 4, 7, 'A', 'pooja.v@student.sicms.edu', '+91 90001 20002', '+91 90002 20002', 7.8, 0, 'MATLAB, Signal Processing, C++', 'Active'],
      ['stu_11', '22ECE003', 'Harsh Gupta', 'dept_ece', 'ECE', '2026-27', 4, 7, 'A', 'harsh.g@student.sicms.edu', '+91 90001 20003', '+91 90002 20003', 6.9, 1, 'PCB Design, Arduino, C', 'Active'],
      ['stu_12', '23ECE001', 'Ishita Roy', 'dept_ece', 'ECE', '2026-27', 3, 5, 'A', 'ishita.r@student.sicms.edu', '+91 90001 20004', '+91 90002 20004', 8.75, 0, 'VHDL, Robotics, Python, Linux', 'Active'],
    ];
    for (const s of studentsRows) {
      insertStudent.run(...s, now, now);
    }

    // 5. Subjects
    const insertSubject = db.prepare(
      `INSERT INTO subjects (id, code, name, departmentId, semester, credits, facultyId, facultyUserId, totalUnits, completedUnits, pendingUnits, completionPercentage, syllabusNotes, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const subjectRows = [
      ['sub_1', 'CS701', 'Database Management Systems', 'dept_cse', 7, 4, 'fac_2', 'usr_fac_cse1', 5, 4, 1, 80, 'Normalization, Indexing, Transactions covered. Recovery in progress.', now, now],
      ['sub_2', 'CS702', 'Machine Learning', 'dept_cse', 7, 4, 'fac_2', 'usr_fac_cse1', 5, 3, 2, 60, 'Regression, Classification, SVM completed. Neural networks next.', now, now],
      ['sub_3', 'CS703', 'Computer Networks', 'dept_cse', 7, 3, 'fac_3', 'usr_fac_cse2', 5, 4, 1, 80, 'TCP/IP, Routing protocols completed. Application layer remaining.', now, now],
      ['sub_4', 'CS501', 'Software Engineering', 'dept_cse', 5, 3, 'fac_4', null, 5, 3, 2, 60, 'SDLC, Agile, UML covered. Testing & DevOps pending.', now, now],
      ['sub_5', 'EC701', 'VLSI Design', 'dept_ece', 7, 4, 'fac_6', null, 5, 4, 1, 80, 'CMOS logic and layout completed.', now, now],
    ];
    for (const sub of subjectRows) {
      insertSubject.run(...sub);
    }

    // 6. Staff Attendance (last 6 working days for CSE faculty)
    const insertStaffAtt = db.prepare(
      `INSERT INTO staffAttendance (id, facultyId, facultyUserId, departmentId, date, status, remarks, markedBy, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const cseFacs = facultyRows.filter((f) => f[4] === 'dept_cse');
    let saCounter = 1;
    for (let d = 5; d >= 0; d--) {
      const dateStr = isoDateDaysAgo(d);
      cseFacs.forEach((f, idx) => {
        let status = 'Present';
        let remarks = '';
        if (d === 2 && idx === 3) {
          status = 'Leave';
          remarks = 'Approved casual leave';
        } else if (d === 4 && idx === 4) {
          status = 'Absent';
          remarks = 'Unplanned absence';
        } else if (d === 0 && idx === 2) {
          status = 'Leave';
          remarks = 'Conference travel';
        }
        insertStaffAtt.run(`sa_${saCounter++}`, f[0], f[2], 'dept_cse', dateStr, status, remarks, 'usr_hod_cse', now, now);
      });
    }

    // 7. Student Attendance (last 5 days for Sem 7 CSE subjects)
    const insertStuAtt = db.prepare(
      `INSERT INTO studentAttendance (id, studentId, subjectId, departmentId, semester, section, date, status, markedBy, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const sem7CseStudents = studentsRows.filter((s) => s[3] === 'dept_cse' && s[7] === 7);
    let staCounter = 1;
    for (let d = 4; d >= 0; d--) {
      const dateStr = isoDateDaysAgo(d);
      for (const subId of ['sub_1', 'sub_2', 'sub_3']) {
        sem7CseStudents.forEach((stu, idx) => {
          const isAbsent =
            (idx === 4 && d % 2 === 0) ||
            (idx === 2 && d === 1 && subId === 'sub_2') ||
            (idx === 1 && d === 0 && subId === 'sub_1');
          insertStuAtt.run(
            `sta_${staCounter++}`,
            stu[0],
            subId,
            'dept_cse',
            7,
            'A',
            dateStr,
            isAbsent ? 'Absent' : 'Present',
            subId === 'sub_3' ? 'usr_fac_cse2' : 'usr_fac_cse1',
            now,
            now
          );
        });
      }
    }

    // 8. Syllabus Reports
    const insertSyl = db.prepare(
      `INSERT INTO syllabusReports (id, subjectId, departmentId, facultyId, facultyUserId, totalUnits, completedUnits, pendingUnits, completionPercentage, topicSummary, reportDate, submittedBy, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertSyl.run('syl_1', 'sub_1', 'dept_cse', 'fac_2', 'usr_fac_cse1', 5, 4, 1, 80, 'Completed Unit 4: Transaction Management & Concurrency Control (2PL, Serializability).', isoDateDaysAgo(2), 'usr_fac_cse1', now);
    insertSyl.run('syl_2', 'sub_2', 'dept_cse', 'fac_2', 'usr_fac_cse1', 5, 3, 2, 60, 'Completed Unit 3: Decision Trees, Random Forests, and SVM kernel tricks.', isoDateDaysAgo(1), 'usr_fac_cse1', now);
    insertSyl.run('syl_3', 'sub_3', 'dept_cse', 'fac_3', 'usr_fac_cse2', 5, 4, 1, 80, 'Completed Unit 4: Transport Layer TCP Congestion Control & Flow Control.', isoDateDaysAgo(3), 'usr_fac_cse2', now);

    // 9. Fee Records & 10. Verified Fee Transactions
    const insertFee = db.prepare(
      `INSERT INTO feeRecords (id, studentId, rollNumber, studentName, departmentId, academicYear, semester, totalFee, paidAmount, pendingAmount, dueDate, paymentStatus, lastVerifiedTransactionId, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertTx = db.prepare(
      `INSERT INTO feeTransactions (id, feeRecordId, studentId, departmentId, amount, paymentMethod, transactionRef, receiptNumber, verified, verifiedBy, verifiedByName, notes, paidAt, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`
    );

    const feeSeeds = [
      { id: 'fee_1', stu: studentsRows[0], total: 95000, tx: [{ id: 'tx_1', amt: 95000, method: 'NEFT/RTGS', ref: 'NEFT2610018821', rcpt: 'RCP-2026-0001', days: 18 }] },
      { id: 'fee_2', stu: studentsRows[1], total: 95000, tx: [{ id: 'tx_2', amt: 60000, method: 'UPI', ref: 'UPI26100991234', rcpt: 'RCP-2026-0002', days: 12 }] },
      { id: 'fee_3', stu: studentsRows[2], total: 95000, tx: [{ id: 'tx_3', amt: 95000, method: 'Card', ref: 'CRD26101144512', rcpt: 'RCP-2026-0003', days: 15 }] },
      { id: 'fee_4', stu: studentsRows[3], total: 95000, tx: [{ id: 'tx_4', amt: 45000, method: 'UPI', ref: 'UPI26101588321', rcpt: 'RCP-2026-0004', days: 9 }] },
      { id: 'fee_5', stu: studentsRows[4], total: 95000, tx: [] },
      { id: 'fee_6', stu: studentsRows[5], total: 95000, tx: [{ id: 'tx_5', amt: 95000, method: 'NEFT/RTGS', ref: 'NEFT26102077641', rcpt: 'RCP-2026-0005', days: 20 }] },
      { id: 'fee_7', stu: studentsRows[6], total: 90000, tx: [{ id: 'tx_6', amt: 50000, method: 'Demand Draft', ref: 'DD202699231', rcpt: 'RCP-2026-0006', days: 14 }] },
      { id: 'fee_8', stu: studentsRows[8], total: 92000, tx: [{ id: 'tx_7', amt: 92000, method: 'UPI', ref: 'UPI26102211904', rcpt: 'RCP-2026-0007', days: 11 }] },
      { id: 'fee_9', stu: studentsRows[9], total: 92000, tx: [{ id: 'tx_8', amt: 42000, method: 'Card', ref: 'CRD26102566712', rcpt: 'RCP-2026-0008', days: 6 }] },
      { id: 'fee_10', stu: studentsRows[10], total: 92000, tx: [] },
    ];

    for (const f of feeSeeds) {
      const paid = f.tx.reduce((sum, t) => sum + t.amt, 0);
      const pending = f.total - paid;
      const status = paid === 0 ? 'Unpaid' : pending === 0 ? 'Paid' : 'Partial';
      const lastTxId = f.tx.length > 0 ? f.tx[f.tx.length - 1].id : null;
      insertFee.run(
        f.id, f.stu[0], f.stu[1], f.stu[2], f.stu[3],
        '2026-27', f.stu[7], f.total, paid, pending, isoDateDaysAhead(20), status, lastTxId, now, now
      );
      for (const t of f.tx) {
        const paidAt = new Date(Date.now() - t.days * 86400000).toISOString();
        insertTx.run(t.id, f.id, f.stu[0], f.stu[3], t.amt, t.method, t.ref, t.rcpt, 'usr_ao', 'Mr. Venkatesh Nair', 'Semester tuition fee payment verified via bank statement.', paidAt, paidAt);
      }
    }

    // 11. Companies
    const insertComp = db.prepare(
      `INSERT INTO companies (id, name, industry, website, hrName, hrEmail, hrPhone, location, description, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertComp.run('cmp_1', 'Razorpay', 'FinTech', 'https://razorpay.com', 'Kavita Singh', 'campus@razorpay.com', '+91 80 4123 4567', 'Bengaluru', 'Leading payments and banking platform for Indian businesses.', now, now);
    insertComp.run('cmp_2', 'Infosys', 'IT Services', 'https://infosys.com', 'Ramesh Subramanian', 'university@infosys.com', '+91 80 2852 0261', 'Hyderabad / Pune', 'Global leader in next-generation digital services and consulting.', now, now);
    insertComp.run('cmp_3', 'Qualcomm India', 'Semiconductors', 'https://qualcomm.com', 'Anil Deshmukh', 'india.campus@qualcomm.com', '+91 40 6695 0000', 'Hyderabad', 'Wireless technology innovator specializing in 5G and SoC design.', now, now);

    // 12. Job Notifications
    const insertJob = db.prepare(
      `INSERT INTO jobNotifications (id, companyId, companyName, jobRole, description, eligibilityCriteria, minCgpa, maxBacklogs, eligibleDepartments, requiredSkills, salaryPackage, jobLocation, applicationDeadline, expiryDate, status, createdBy, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertJob.run(
      'job_1', 'cmp_1', 'Razorpay', 'Software Development Engineer - I',
      'Design and ship scalable payment APIs and merchant dashboard experiences using modern cloud architectures.',
      'B.Tech CSE/ECE with CGPA >= 8.0 and zero active backlogs.',
      8.0, 0, JSON.stringify(['dept_cse']), 'TypeScript, React, Node.js, Go, SQL', '₹18 LPA', 'Bengaluru (Hybrid)',
      isoDateDaysAhead(14), isoDateDaysAhead(16), 'Published', 'usr_placement', now, now
    );
    insertJob.run(
      'job_2', 'cmp_2', 'Infosys', 'Specialist Programmer',
      'Work on full-stack enterprise digital transformation projects with global clients.',
      'B.Tech CSE/ECE with CGPA >= 7.0 and zero active backlogs.',
      7.0, 0, JSON.stringify(['dept_cse', 'dept_ece']), 'Java, Python, SQL, Cloud Basics', '₹9.5 LPA', 'Hyderabad / Pune',
      isoDateDaysAhead(10), isoDateDaysAhead(12), 'Published', 'usr_placement', now, now
    );
    insertJob.run(
      'job_3', 'cmp_3', 'Qualcomm India', 'Associate Embedded Engineer',
      'Develop firmware and modem software for next-generation mobile chipsets.',
      'B.Tech ECE/CSE with CGPA >= 7.5 and zero backlogs.',
      7.5, 0, JSON.stringify(['dept_ece', 'dept_cse']), 'Embedded C, Verilog, Linux, Computer Architecture', '₹14.5 LPA', 'Hyderabad',
      isoDateDaysAhead(21), isoDateDaysAhead(24), 'Published', 'usr_placement', now, now
    );

    // 13. Job Applications
    const insertApp = db.prepare(
      `INSERT INTO jobApplications (id, notificationId, companyId, companyName, jobRole, studentId, rollNumber, studentName, departmentId, cgpa, status, remarks, appliedAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const appSeeds = [
      ['app_1', 'job_1', 'cmp_1', 'Razorpay', 'Software Development Engineer - I', studentsRows[0], 'Selected', 'Strong system design and coding rounds.'],
      ['app_2', 'job_1', 'cmp_1', 'Razorpay', 'Software Development Engineer - I', studentsRows[1], 'Shortlisted', 'Cleared online assessment; interview scheduled.'],
      ['app_3', 'job_1', 'cmp_1', 'Razorpay', 'Software Development Engineer - I', studentsRows[3], 'Shortlisted', 'Strong DSA performance.'],
      ['app_4', 'job_1', 'cmp_1', 'Razorpay', 'Software Development Engineer - I', studentsRows[5], 'Registered', 'Awaiting coding round slot.'],
      ['app_5', 'job_2', 'cmp_2', 'Infosys', 'Specialist Programmer', studentsRows[2], 'Selected', 'Offer letter issued.'],
      ['app_6', 'job_2', 'cmp_2', 'Infosys', 'Specialist Programmer', studentsRows[8], 'Shortlisted', 'Invited for technical interview.'],
      ['app_7', 'job_2', 'cmp_2', 'Infosys', 'Specialist Programmer', studentsRows[9], 'Rejected', 'Did not clear coding cut-off.'],
      ['app_8', 'job_3', 'cmp_3', 'Qualcomm India', 'Associate Embedded Engineer', studentsRows[8], 'Shortlisted', 'Excellent Verilog assignment score.'],
      ['app_9', 'job_3', 'cmp_3', 'Qualcomm India', 'Associate Embedded Engineer', studentsRows[0], 'Registered', 'Application received.'],
    ];
    for (const [id, nid, cid, cname, role, stu, status, remarks] of appSeeds) {
      insertApp.run(id, nid, cid, cname, role, stu[0], stu[1], stu[2], stu[3], stu[12], status, remarks, now, now);
    }

    // 14. Announcements
    const insertAnn = db.prepare(
      `INSERT INTO announcements (id, title, message, category, priority, targetRoles, expiryDate, published, createdBy, createdByName, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`
    );
    insertAnn.run('ann_1', 'Razorpay Campus Drive - Pre-Placement Talk', 'Mandatory pre-placement talk for shortlisted CSE final-year students on Friday at 10:30 AM in Main Auditorium.', 'Placement', 'High', JSON.stringify(['hod', 'faculty', 'placement']), isoDateDaysAhead(14), 'usr_placement', 'Ms. Priya Menon', now, now);
    insertAnn.run('ann_2', 'Mid-Semester Syllabus Completion Audit', 'All CSE faculty members are requested to update Unit 4 progress and submit syllabus reports by end of this week.', 'Academic', 'High', JSON.stringify(['hod', 'faculty']), isoDateDaysAhead(7), 'usr_hod_cse', 'Dr. Rajeshwar Rao', now, now);
    insertAnn.run('ann_3', 'Semester Tuition Fee Due Reminder', 'Students with pending dues for Academic Year 2026-27 must complete verified payments before the deadline to avoid late charges.', 'Fee', 'Normal', JSON.stringify(['ao', 'hod']), isoDateDaysAhead(20), 'usr_ao', 'Mr. Venkatesh Nair', now, now);

    // Audit Log
    db.prepare(
      `INSERT INTO auditLogs (id, entityType, entityId, action, summary, actorId, actorName, actorRole, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run('aud_1', 'system', 'init', 'SEED', 'Initialized centralized college database with 14 collections and role accounts.', 'system', 'System Bootstrap', 'hod', now);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function writeAuditLog(db, { entityType, entityId, action, summary, user }) {
  const id = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  db.prepare(
    `INSERT INTO auditLogs (id, entityType, entityId, action, summary, actorId, actorName, actorRole, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, entityType, entityId, action, summary, user.id, user.name, user.role, new Date().toISOString());
}
