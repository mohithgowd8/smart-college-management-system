import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { openDatabase, writeAuditLog } from './db.mjs';
import {
  createSessionToken,
  generateId,
  generateResetToken,
  hashPassword,
  hashToken,
  requireAuth,
  requireRoles,
  requireSameDepartment,
  sendJson,
  verifyPassword,
} from './auth.mjs';
import {
  assertFields,
  cleanString,
  computeFeeStatus,
  isDateStr,
  isEmail,
  isNonEmptyString,
  isNonNegativeInt,
  isPhone,
  isPositiveNumber,
  toNumber,
} from './validation.mjs';

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '127.0.0.1';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const db = openDatabase();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Request payload too large.'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (ALLOWED_ORIGIN === '*') {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  } else if (origin === ALLOWED_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
}

function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return val.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

function mapJobRow(row) {
  if (!row) return row;
  return {
    ...row,
    eligibleDepartments: parseJsonArray(row.eligibleDepartments),
  };
}

function mapAnnouncementRow(row) {
  if (!row) return row;
  return {
    ...row,
    targetRoles: parseJsonArray(row.targetRoles),
    published: Boolean(row.published),
  };
}

function handleError(res, err) {
  const msg = err?.message || 'Internal server error';
  if (msg.includes('UNIQUE constraint failed')) {
    const field = msg.split(': ')[1] || 'record';
    return sendJson(res, 409, { error: `Duplicate record: ${field} already exists.` });
  }
  if (msg.includes('CHECK constraint failed')) {
    return sendJson(res, 400, { error: `Validation constraint failed: ${msg}` });
  }
  if (msg.includes('FOREIGN KEY constraint failed')) {
    return sendJson(res, 400, { error: 'Referenced record does not exist or has linked records.' });
  }
  if (msg === 'Invalid JSON payload.' || msg === 'Request payload too large.') {
    return sendJson(res, 400, { error: msg });
  }
  console.error('[API Error]', err);
  return sendJson(res, 500, { error: 'Unexpected server error.' });
}

function matchRoute(method, pathname, patternMethod, pattern) {
  if (method !== patternMethod) return null;
  const pParts = pathname.split('/').filter(Boolean);
  const rParts = pattern.split('/').filter(Boolean);
  if (pParts.length !== rParts.length) return null;
  const params = {};
  for (let i = 0; i < rParts.length; i++) {
    if (rParts[i].startsWith(':')) {
      params[rParts[i].slice(1)] = decodeURIComponent(pParts[i]);
    } else if (rParts[i] !== pParts[i]) {
      return null;
    }
  }
  return params;
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.searchParams;
  const method = req.method || 'GET';

  try {
    // Health check
    if (method === 'GET' && pathname === '/api/health') {
      const deptCount = db.prepare('SELECT COUNT(*) as c FROM departments').get().c;
      return sendJson(res, 200, { status: 'ok', provider: 'sqlite-api', departments: deptCount, time: new Date().toISOString() });
    }

    // ---------- AUTH ----------
    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readBody(req);
      const email = cleanString(body.email).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';
      if (!isEmail(email) || !password) {
        return sendJson(res, 400, { error: 'Please provide a valid email address and password.' });
      }
      const user = db.prepare('SELECT * FROM users WHERE lower(email) = ?').get(email);
      if (!user || !user.isActive || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid email address or password.' });
      }
      const sessionId = generateId('ses');
      const { token, expiresAt } = createSessionToken({ sid: sessionId, uid: user.id, role: user.role });
      db.prepare('INSERT INTO sessions (id, userId, expiresAt, revoked, createdAt) VALUES (?, ?, ?, 0, ?)').run(
        sessionId, user.id, expiresAt, new Date().toISOString()
      );
      const safeUser = {
        id: user.id, email: user.email, name: user.name, role: user.role,
        departmentId: user.departmentId, title: user.title, phone: user.phone,
        avatarInitials: user.avatarInitials, isActive: Boolean(user.isActive),
      };
      return sendJson(res, 200, { token, expiresAt, user: safeUser });
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      const user = requireAuth(req, res, db);
      if (!user) return;
      db.prepare('UPDATE sessions SET revoked = 1 WHERE id = ?').run(user.sessionId);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'GET' && pathname === '/api/auth/me') {
      const user = requireAuth(req, res, db);
      if (!user) return;
      const { sessionId, ...safeUser } = user;
      return sendJson(res, 200, { user: { ...safeUser, isActive: Boolean(safeUser.isActive) } });
    }

    if (method === 'POST' && pathname === '/api/auth/forgot-password') {
      const body = await readBody(req);
      const email = cleanString(body.email).toLowerCase();
      if (!isEmail(email)) {
        return sendJson(res, 400, { error: 'Please enter a valid email address.' });
      }
      const user = db.prepare('SELECT id, email FROM users WHERE lower(email) = ?').get(email);
      if (!user) {
        return sendJson(res, 200, {
          ok: true,
          message: 'If an account with that email exists, a password reset token has been generated.',
        });
      }
      const rawToken = generateResetToken();
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      db.prepare(
        'INSERT INTO passwordResets (id, userId, tokenHash, expiresAt, used, createdAt) VALUES (?, ?, ?, ?, 0, ?)'
      ).run(generateId('rst'), user.id, tokenHash, expiresAt, new Date().toISOString());

      // Local API mode has no SMTP server, so we return the single-use token clearly for local reset verification.
      return sendJson(res, 200, {
        ok: true,
        message: 'Reset token generated (local API mode without SMTP). Use it below within 15 minutes.',
        devResetToken: rawToken,
        expiresAt,
      });
    }

    if (method === 'POST' && pathname === '/api/auth/reset-password') {
      const body = await readBody(req);
      const resetToken = cleanString(body.token);
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
      if (!resetToken || newPassword.length < 8) {
        return sendJson(res, 400, { error: 'Reset token and a new password (min 8 characters) are required.' });
      }
      const tokenHash = hashToken(resetToken);
      const record = db.prepare(
        'SELECT * FROM passwordResets WHERE tokenHash = ? AND used = 0'
      ).get(tokenHash);
      if (!record || new Date(record.expiresAt).getTime() < Date.now()) {
        return sendJson(res, 400, { error: 'Reset token is invalid or has expired.' });
      }
      const newHash = hashPassword(newPassword);
      db.exec('BEGIN');
      try {
        db.prepare('UPDATE users SET passwordHash = ?, updatedAt = ? WHERE id = ?').run(newHash, new Date().toISOString(), record.userId);
        db.prepare('UPDATE passwordResets SET used = 1 WHERE id = ?').run(record.id);
        db.prepare('UPDATE sessions SET revoked = 1 WHERE userId = ?').run(record.userId);
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
      return sendJson(res, 200, { ok: true, message: 'Password updated successfully. Please log in with your new password.' });
    }

    // All remaining /api routes require authentication
    if (pathname.startsWith('/api/')) {
      const user = requireAuth(req, res, db);
      if (!user) return;
      const now = new Date().toISOString();

      // ---------- DEPARTMENTS ----------
      if (method === 'GET' && pathname === '/api/departments') {
        const rows = db.prepare('SELECT * FROM departments ORDER BY code ASC').all();
        return sendJson(res, 200, rows);
      }

      // ---------- AUDIT LOGS ----------
      if (method === 'GET' && pathname === '/api/audit-logs') {
        if (!requireRoles(res, user, ['hod', 'ao', 'placement'])) return;
        const limit = Math.min(100, Math.max(1, Number(query.get('limit') || 30)));
        const rows = db.prepare('SELECT * FROM auditLogs ORDER BY createdAt DESC LIMIT ?').all(limit);
        return sendJson(res, 200, rows);
      }

      // ---------- FACULTY ----------
      if (method === 'GET' && pathname === '/api/faculty') {
        let rows;
        if (user.role === 'hod' || user.role === 'faculty') {
          rows = db.prepare('SELECT * FROM faculty WHERE departmentId = ? ORDER BY staffId ASC').all(user.departmentId);
        } else {
          rows = db.prepare('SELECT * FROM faculty ORDER BY departmentId ASC, staffId ASC').all();
        }
        return sendJson(res, 200, rows);
      }

      if (method === 'POST' && pathname === '/api/faculty') {
        if (!requireRoles(res, user, ['hod'])) return;
        const body = await readBody(req);
        const deptId = cleanString(body.departmentId) || user.departmentId;
        if (!requireSameDepartment(res, user, deptId)) return;

        const errors = assertFields(body, [
          ['staffId', (v) => isNonEmptyString(v, 2, 40), 'Required (2-40 chars)'],
          ['name', (v) => isNonEmptyString(v, 2, 120), 'Required (2-120 chars)'],
          ['designation', (v) => isNonEmptyString(v, 2, 80), 'Required'],
          ['email', isEmail, 'Valid email required'],
          ['phone', isPhone, 'Valid phone number required'],
          ['employmentType', (v) => ['Permanent', 'Contract', 'Visiting'].includes(v), 'Invalid employment type'],
          ['joiningDate', isDateStr, 'Use YYYY-MM-DD'],
          ['qualification', (v) => isNonEmptyString(v, 2, 100), 'Required'],
          ['specialization', (v) => isNonEmptyString(v, 2, 120), 'Required'],
        ]);
        if (errors.length) return sendJson(res, 400, { error: errors.join('; ') });

        const id = generateId('fac');
        const status = ['Active', 'On Leave', 'Inactive'].includes(body.status) ? body.status : 'Active';
        db.prepare(
          `INSERT INTO faculty (id, staffId, userId, name, departmentId, designation, email, phone, employmentType, joiningDate, qualification, specialization, status, createdAt, updatedAt)
           VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          id, cleanString(body.staffId).toUpperCase(), cleanString(body.name), deptId,
          cleanString(body.designation), cleanString(body.email).toLowerCase(), cleanString(body.phone),
          body.employmentType, body.joiningDate, cleanString(body.qualification),
          cleanString(body.specialization), status, now, now
        );
        writeAuditLog(db, { entityType: 'faculty', entityId: id, action: 'CREATE', summary: `Added staff ${body.staffId} (${body.name})`, user });
        return sendJson(res, 201, db.prepare('SELECT * FROM faculty WHERE id = ?').get(id));
      }

      let params = matchRoute(method, pathname, 'PUT', '/api/faculty/:id');
      if (params) {
        if (!requireRoles(res, user, ['hod'])) return;
        const existing = db.prepare('SELECT * FROM faculty WHERE id = ?').get(params.id);
        if (!existing) return sendJson(res, 404, { error: 'Staff member not found.' });
        if (!requireSameDepartment(res, user, existing.departmentId)) return;
        const body = await readBody(req);
        const name = cleanString(body.name) || existing.name;
        const designation = cleanString(body.designation) || existing.designation;
        const email = cleanString(body.email).toLowerCase() || existing.email;
        const phone = cleanString(body.phone) || existing.phone;
        const employmentType = ['Permanent', 'Contract', 'Visiting'].includes(body.employmentType) ? body.employmentType : existing.employmentType;
        const joiningDate = isDateStr(body.joiningDate) ? body.joiningDate : existing.joiningDate;
        const qualification = cleanString(body.qualification) || existing.qualification;
        const specialization = cleanString(body.specialization) || existing.specialization;
        const status = ['Active', 'On Leave', 'Inactive'].includes(body.status) ? body.status : existing.status;

        if (!isEmail(email) || !isPhone(phone)) {
          return sendJson(res, 400, { error: 'Valid email and phone number are required.' });
        }
        db.prepare(
          `UPDATE faculty SET name=?, designation=?, email=?, phone=?, employmentType=?, joiningDate=?, qualification=?, specialization=?, status=?, updatedAt=? WHERE id=?`
        ).run(name, designation, email, phone, employmentType, joiningDate, qualification, specialization, status, now, params.id);
        writeAuditLog(db, { entityType: 'faculty', entityId: params.id, action: 'UPDATE', summary: `Updated staff ${existing.staffId} (${name})`, user });
        return sendJson(res, 200, db.prepare('SELECT * FROM faculty WHERE id = ?').get(params.id));
      }

      params = matchRoute(method, pathname, 'DELETE', '/api/faculty/:id');
      if (params) {
        if (!requireRoles(res, user, ['hod'])) return;
        const existing = db.prepare('SELECT * FROM faculty WHERE id = ?').get(params.id);
        if (!existing) return sendJson(res, 404, { error: 'Staff member not found.' });
        if (!requireSameDepartment(res, user, existing.departmentId)) return;
        db.prepare('UPDATE subjects SET facultyId = NULL, facultyUserId = NULL WHERE facultyId = ?').run(params.id);
        db.prepare('DELETE FROM faculty WHERE id = ?').run(params.id);
        writeAuditLog(db, { entityType: 'faculty', entityId: params.id, action: 'DELETE', summary: `Removed staff ${existing.staffId} (${existing.name})`, user });
        return sendJson(res, 200, { ok: true });
      }

      // ---------- STUDENTS ----------
      if (method === 'GET' && pathname === '/api/students') {
        const deptFilter = query.get('departmentId');
        const semFilter = query.get('semester');
        let sql = 'SELECT * FROM students WHERE 1=1';
        const args = [];
        if (user.role === 'hod' || user.role === 'faculty') {
          sql += ' AND departmentId = ?';
          args.push(user.departmentId);
        } else if (deptFilter) {
          sql += ' AND departmentId = ?';
          args.push(deptFilter);
        }
        if (semFilter) {
          sql += ' AND semester = ?';
          args.push(Number(semFilter));
        }
        sql += ' ORDER BY rollNumber ASC';
        return sendJson(res, 200, db.prepare(sql).all(...args));
      }

      if (method === 'POST' && pathname === '/api/students') {
        if (!requireRoles(res, user, ['hod'])) return;
        const body = await readBody(req);
        const deptId = cleanString(body.departmentId) || user.departmentId;
        if (!requireSameDepartment(res, user, deptId)) return;

        const dept = db.prepare('SELECT * FROM departments WHERE id = ?').get(deptId);
        if (!dept) return sendJson(res, 400, { error: 'Invalid department.' });

        const year = toNumber(body.year);
        const semester = toNumber(body.semester);
        const cgpa = toNumber(body.cgpa, 0);
        const backlogs = toNumber(body.backlogs, 0);

        const errors = assertFields({ ...body, year, semester, cgpa, backlogs }, [
          ['rollNumber', (v) => isNonEmptyString(v, 3, 30), 'Required (3-30 chars)'],
          ['name', (v) => isNonEmptyString(v, 2, 120), 'Required'],
          ['academicYear', (v) => isNonEmptyString(v, 4, 20), 'Required'],
          ['year', (v) => Number.isInteger(v) && v >= 1 && v <= 4, 'Must be 1 to 4'],
          ['semester', (v) => Number.isInteger(v) && v >= 1 && v <= 8, 'Must be 1 to 8'],
          ['email', isEmail, 'Valid email required'],
          ['phone', isPhone, 'Valid phone required'],
          ['guardianPhone', isPhone, 'Valid guardian phone required'],
          ['cgpa', (v) => Number.isFinite(v) && v >= 0 && v <= 10, 'Must be 0 to 10'],
          ['backlogs', isNonNegativeInt, 'Must be >= 0'],
        ]);
        if (errors.length) return sendJson(res, 400, { error: errors.join('; ') });

        const id = generateId('stu');
        db.prepare(
          `INSERT INTO students (id, rollNumber, name, departmentId, branch, academicYear, year, semester, section, email, phone, guardianPhone, cgpa, backlogs, skills, status, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          id, cleanString(body.rollNumber).toUpperCase(), cleanString(body.name), deptId,
          cleanString(body.branch) || dept.code, cleanString(body.academicYear), year, semester,
          cleanString(body.section) || 'A', cleanString(body.email).toLowerCase(),
          cleanString(body.phone), cleanString(body.guardianPhone), cgpa, backlogs,
          cleanString(body.skills), ['Active', 'Detained', 'Graduated'].includes(body.status) ? body.status : 'Active',
          now, now
        );
        writeAuditLog(db, { entityType: 'student', entityId: id, action: 'CREATE', summary: `Added student ${body.rollNumber} (${body.name})`, user });
        return sendJson(res, 201, db.prepare('SELECT * FROM students WHERE id = ?').get(id));
      }

      params = matchRoute(method, pathname, 'PUT', '/api/students/:id');
      if (params) {
        if (!requireRoles(res, user, ['hod'])) return;
        const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(params.id);
        if (!existing) return sendJson(res, 404, { error: 'Student not found.' });
        if (!requireSameDepartment(res, user, existing.departmentId)) return;
        const body = await readBody(req);
        const name = cleanString(body.name) || existing.name;
        const academicYear = cleanString(body.academicYear) || existing.academicYear;
        const year = body.year !== undefined ? toNumber(body.year) : existing.year;
        const semester = body.semester !== undefined ? toNumber(body.semester) : existing.semester;
        const section = cleanString(body.section) || existing.section;
        const email = cleanString(body.email).toLowerCase() || existing.email;
        const phone = cleanString(body.phone) || existing.phone;
        const guardianPhone = cleanString(body.guardianPhone) || existing.guardianPhone;
        const cgpa = body.cgpa !== undefined ? toNumber(body.cgpa) : existing.cgpa;
        const backlogs = body.backlogs !== undefined ? toNumber(body.backlogs) : existing.backlogs;
        const skills = body.skills !== undefined ? cleanString(body.skills) : existing.skills;
        const status = ['Active', 'Detained', 'Graduated'].includes(body.status) ? body.status : existing.status;

        if (!isEmail(email) || !isPhone(phone) || cgpa < 0 || cgpa > 10 || backlogs < 0 || semester < 1 || semester > 8) {
          return sendJson(res, 400, { error: 'Invalid student field values.' });
        }
        db.prepare(
          `UPDATE students SET name=?, academicYear=?, year=?, semester=?, section=?, email=?, phone=?, guardianPhone=?, cgpa=?, backlogs=?, skills=?, status=?, updatedAt=? WHERE id=?`
        ).run(name, academicYear, year, semester, section, email, phone, guardianPhone, cgpa, backlogs, skills, status, now, params.id);
        // Keep denormalized names in feeRecords/jobApplications fresh
        db.prepare('UPDATE feeRecords SET studentName = ?, updatedAt = ? WHERE studentId = ?').run(name, now, params.id);
        db.prepare('UPDATE jobApplications SET studentName = ?, cgpa = ?, updatedAt = ? WHERE studentId = ?').run(name, cgpa, now, params.id);
        writeAuditLog(db, { entityType: 'student', entityId: params.id, action: 'UPDATE', summary: `Updated student ${existing.rollNumber} (${name})`, user });
        return sendJson(res, 200, db.prepare('SELECT * FROM students WHERE id = ?').get(params.id));
      }

      params = matchRoute(method, pathname, 'DELETE', '/api/students/:id');
      if (params) {
        if (!requireRoles(res, user, ['hod'])) return;
        const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(params.id);
        if (!existing) return sendJson(res, 404, { error: 'Student not found.' });
        if (!requireSameDepartment(res, user, existing.departmentId)) return;
        db.prepare('DELETE FROM students WHERE id = ?').run(params.id);
        writeAuditLog(db, { entityType: 'student', entityId: params.id, action: 'DELETE', summary: `Deleted student ${existing.rollNumber}`, user });
        return sendJson(res, 200, { ok: true });
      }

      // ---------- STAFF ATTENDANCE ----------
      if (method === 'GET' && pathname === '/api/staff-attendance') {
        if (!requireRoles(res, user, ['hod', 'faculty'])) return;
        const dateFilter = query.get('date');
        const monthFilter = query.get('month');
        let sql = `SELECT sa.*, f.name as facultyName, f.staffId, f.designation
                   FROM staffAttendance sa
                   JOIN faculty f ON f.id = sa.facultyId
                   WHERE sa.departmentId = ?`;
        const args = [user.departmentId];
        if (user.role === 'faculty') {
          sql += ' AND sa.facultyUserId = ?';
          args.push(user.id);
        }
        if (dateFilter) {
          sql += ' AND sa.date = ?';
          args.push(dateFilter);
        }
        if (monthFilter) {
          sql += ' AND sa.date LIKE ?';
          args.push(`${monthFilter}%`);
        }
        sql += ' ORDER BY sa.date DESC, f.staffId ASC';
        return sendJson(res, 200, db.prepare(sql).all(...args));
      }

      if (method === 'POST' && pathname === '/api/staff-attendance/bulk') {
        if (!requireRoles(res, user, ['hod'])) return;
        const body = await readBody(req);
        const date = cleanString(body.date);
        const records = Array.isArray(body.records) ? body.records : [];
        if (!isDateStr(date) || records.length === 0) {
          return sendJson(res, 400, { error: 'Valid date (YYYY-MM-DD) and at least one attendance record are required.' });
        }
        const upsert = db.prepare(
          `INSERT INTO staffAttendance (id, facultyId, facultyUserId, departmentId, date, status, remarks, markedBy, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(facultyId, date) DO UPDATE SET status=excluded.status, remarks=excluded.remarks, markedBy=excluded.markedBy, updatedAt=excluded.updatedAt`
        );
        db.exec('BEGIN');
        try {
          for (const rec of records) {
            if (!['Present', 'Absent', 'Leave'].includes(rec.status)) {
              throw new Error('Invalid status. Use Present, Absent, or Leave.');
            }
            const fac = db.prepare('SELECT * FROM faculty WHERE id = ?').get(rec.facultyId);
            if (!fac || fac.departmentId !== user.departmentId) {
              throw new Error('Unauthorized faculty record or department mismatch.');
            }
            upsert.run(generateId('sa'), fac.id, fac.userId, fac.departmentId, date, rec.status, cleanString(rec.remarks), user.id, now, now);
          }
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          return sendJson(res, 400, { error: err.message });
        }
        writeAuditLog(db, { entityType: 'staffAttendance', entityId: date, action: 'MARK', summary: `Marked staff attendance for ${records.length} staff on ${date}`, user });
        return sendJson(res, 200, { ok: true, count: records.length, date });
      }

      // ---------- SUBJECTS ----------
      if (method === 'GET' && pathname === '/api/subjects') {
        let sql = `SELECT s.*, f.name as facultyName FROM subjects s LEFT JOIN faculty f ON f.id = s.facultyId`;
        const args = [];
        if (user.role === 'hod' || user.role === 'faculty') {
          sql += ' WHERE s.departmentId = ?';
          args.push(user.departmentId);
        }
        sql += ' ORDER BY s.semester DESC, s.code ASC';
        return sendJson(res, 200, db.prepare(sql).all(...args));
      }

      if (method === 'POST' && pathname === '/api/subjects') {
        if (!requireRoles(res, user, ['hod'])) return;
        const body = await readBody(req);
        const totalUnits = toNumber(body.totalUnits, 5);
        const credits = toNumber(body.credits, 3);
        const semester = toNumber(body.semester);
        if (!isNonEmptyString(body.code, 2, 20) || !isNonEmptyString(body.name, 2, 120) || !Number.isInteger(semester) || totalUnits < 1) {
          return sendJson(res, 400, { error: 'Valid subject code, name, semester, and totalUnits are required.' });
        }
        const fac = body.facultyId ? db.prepare('SELECT * FROM faculty WHERE id = ?').get(body.facultyId) : null;
        if (fac && fac.departmentId !== user.departmentId) {
          return sendJson(res, 403, { error: 'Cannot assign faculty from another department.' });
        }
        const id = generateId('sub');
        db.prepare(
          `INSERT INTO subjects (id, code, name, departmentId, semester, credits, facultyId, facultyUserId, totalUnits, completedUnits, pendingUnits, completionPercentage, syllabusNotes, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?, ?, ?)`
        ).run(id, cleanString(body.code).toUpperCase(), cleanString(body.name), user.departmentId, semester, credits, fac?.id || null, fac?.userId || null, totalUnits, totalUnits, cleanString(body.syllabusNotes), now, now);
        writeAuditLog(db, { entityType: 'subject', entityId: id, action: 'CREATE', summary: `Created subject ${body.code} (${body.name})`, user });
        return sendJson(res, 201, db.prepare('SELECT * FROM subjects WHERE id = ?').get(id));
      }

      params = matchRoute(method, pathname, 'PATCH', '/api/subjects/:id/syllabus');
      if (params) {
        if (!requireRoles(res, user, ['faculty', 'hod'])) return;
        const sub = db.prepare('SELECT * FROM subjects WHERE id = ?').get(params.id);
        if (!sub) return sendJson(res, 404, { error: 'Subject not found.' });
        if (!requireSameDepartment(res, user, sub.departmentId)) return;
        const body = await readBody(req);
        const totalUnits = body.totalUnits !== undefined ? toNumber(body.totalUnits) : sub.totalUnits;
        const completedUnits = toNumber(body.completedUnits);
        if (!Number.isInteger(totalUnits) || totalUnits < 1 || !Number.isInteger(completedUnits) || completedUnits < 0 || completedUnits > totalUnits) {
          return sendJson(res, 400, { error: `completedUnits must be an integer between 0 and ${totalUnits}.` });
        }
        const pendingUnits = totalUnits - completedUnits;
        const pct = Math.round((completedUnits / totalUnits) * 100);
        const notes = body.syllabusNotes !== undefined ? cleanString(body.syllabusNotes) : sub.syllabusNotes;
        const reportDate = isDateStr(body.reportDate) ? body.reportDate : now.slice(0, 10);

        db.exec('BEGIN');
        try {
          db.prepare(
            `UPDATE subjects SET totalUnits=?, completedUnits=?, pendingUnits=?, completionPercentage=?, syllabusNotes=?, updatedAt=? WHERE id=?`
          ).run(totalUnits, completedUnits, pendingUnits, pct, notes, now, sub.id);
          db.prepare(
            `INSERT INTO syllabusReports (id, subjectId, departmentId, facultyId, facultyUserId, totalUnits, completedUnits, pendingUnits, completionPercentage, topicSummary, reportDate, submittedBy, createdAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            generateId('syl'), sub.id, sub.departmentId, sub.facultyId, user.id,
            totalUnits, completedUnits, pendingUnits, pct,
            cleanString(body.topicSummary) || notes || `Updated syllabus progress to ${pct}%.`,
            reportDate, user.id, now
          );
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
        writeAuditLog(db, { entityType: 'syllabus', entityId: sub.id, action: 'UPDATE', summary: `Updated ${sub.code} syllabus to ${completedUnits}/${totalUnits} units (${pct}%)`, user });
        return sendJson(res, 200, db.prepare('SELECT s.*, f.name as facultyName FROM subjects s LEFT JOIN faculty f ON f.id = s.facultyId WHERE s.id = ?').get(sub.id));
      }

      // ---------- SYLLABUS REPORTS ----------
      if (method === 'GET' && pathname === '/api/syllabus-reports') {
        if (!requireRoles(res, user, ['hod', 'faculty'])) return;
        const rows = db.prepare(
          `SELECT sr.*, s.code as subjectCode, s.name as subjectName, s.semester, u.name as submittedByName
           FROM syllabusReports sr
           JOIN subjects s ON s.id = sr.subjectId
           LEFT JOIN users u ON u.id = sr.submittedBy
           WHERE sr.departmentId = ?
           ORDER BY sr.createdAt DESC`
        ).all(user.departmentId);
        return sendJson(res, 200, rows);
      }

      // ---------- STUDENT ATTENDANCE ----------
      if (method === 'GET' && pathname === '/api/student-attendance') {
        if (!requireRoles(res, user, ['hod', 'faculty', 'placement'])) return;
        const subjectId = query.get('subjectId');
        const dateFilter = query.get('date');
        const monthFilter = query.get('month');
        const statusFilter = query.get('status');
        let sql = `SELECT sa.*, st.rollNumber, st.name as studentName, sub.code as subjectCode, sub.name as subjectName
                   FROM studentAttendance sa
                   JOIN students st ON st.id = sa.studentId
                   JOIN subjects sub ON sub.id = sa.subjectId
                   WHERE 1=1`;
        const args = [];
        if (user.role !== 'placement') {
          sql += ' AND sa.departmentId = ?';
          args.push(user.departmentId);
        }
        if (subjectId) { sql += ' AND sa.subjectId = ?'; args.push(subjectId); }
        if (dateFilter) { sql += ' AND sa.date = ?'; args.push(dateFilter); }
        if (monthFilter) { sql += ' AND sa.date LIKE ?'; args.push(`${monthFilter}%`); }
        if (statusFilter) { sql += ' AND sa.status = ?'; args.push(statusFilter); }
        sql += ' ORDER BY sa.date DESC, st.rollNumber ASC';
        return sendJson(res, 200, db.prepare(sql).all(...args));
      }

      if (method === 'POST' && pathname === '/api/student-attendance/bulk') {
        if (!requireRoles(res, user, ['faculty', 'hod'])) return;
        const body = await readBody(req);
        const subjectId = cleanString(body.subjectId);
        const date = cleanString(body.date);
        const records = Array.isArray(body.records) ? body.records : [];
        if (!subjectId || !isDateStr(date) || records.length === 0) {
          return sendJson(res, 400, { error: 'Subject, valid date (YYYY-MM-DD), and attendance records are required.' });
        }
        const sub = db.prepare('SELECT * FROM subjects WHERE id = ?').get(subjectId);
        if (!sub) return sendJson(res, 404, { error: 'Subject not found.' });
        if (!requireSameDepartment(res, user, sub.departmentId)) return;

        const upsert = db.prepare(
          `INSERT INTO studentAttendance (id, studentId, subjectId, departmentId, semester, section, date, status, markedBy, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(studentId, subjectId, date) DO UPDATE SET status=excluded.status, markedBy=excluded.markedBy, updatedAt=excluded.updatedAt`
        );
        db.exec('BEGIN');
        try {
          for (const rec of records) {
            if (!['Present', 'Absent'].includes(rec.status)) {
              throw new Error('Invalid status. Use Present or Absent.');
            }
            const stu = db.prepare('SELECT * FROM students WHERE id = ?').get(rec.studentId);
            if (!stu || stu.departmentId !== sub.departmentId) {
              throw new Error('Student not found in subject department.');
            }
            upsert.run(generateId('sta'), stu.id, sub.id, sub.departmentId, stu.semester, stu.section, date, rec.status, user.id, now, now);
          }
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          return sendJson(res, 400, { error: err.message });
        }
        writeAuditLog(db, { entityType: 'studentAttendance', entityId: `${sub.code}:${date}`, action: 'MARK', summary: `Marked ${records.length} students for ${sub.code} on ${date}`, user });
        return sendJson(res, 200, { ok: true, count: records.length, date, subjectId });
      }

      // ---------- FEE RECORDS & VERIFIED TRANSACTIONS ----------
      if (method === 'GET' && pathname === '/api/fee-records') {
        if (!requireRoles(res, user, ['ao', 'hod'])) return;
        let sql = `SELECT fr.*, d.code as departmentCode
                   FROM feeRecords fr
                   JOIN departments d ON d.id = fr.departmentId
                   WHERE 1=1`;
        const args = [];
        if (user.role === 'hod') {
          sql += ' AND fr.departmentId = ?';
          args.push(user.departmentId);
        }
        const deptFilter = query.get('departmentId');
        const statusFilter = query.get('paymentStatus');
        if (deptFilter && user.role === 'ao') { sql += ' AND fr.departmentId = ?'; args.push(deptFilter); }
        if (statusFilter) { sql += ' AND fr.paymentStatus = ?'; args.push(statusFilter); }
        sql += ' ORDER BY fr.rollNumber ASC';
        return sendJson(res, 200, db.prepare(sql).all(...args));
      }

      if (method === 'POST' && pathname === '/api/fee-records') {
        if (!requireRoles(res, user, ['ao'])) return;
        const body = await readBody(req);
        const totalFee = toNumber(body.totalFee);
        const semester = toNumber(body.semester);
        if (!isNonEmptyString(body.studentId) || !isPositiveNumber(totalFee) || !isNonEmptyString(body.academicYear) || !Number.isInteger(semester) || !isDateStr(body.dueDate)) {
          return sendJson(res, 400, { error: 'Valid studentId, academicYear, semester, positive totalFee, and dueDate are required.' });
        }
        // SECURITY: Reject any attempt to mark a new fee record as Paid directly
        if (body.paymentStatus && body.paymentStatus !== 'Unpaid') {
          return sendJson(res, 400, { error: 'New fee records must start as Unpaid. Record a verified payment transaction to credit payments.' });
        }
        if (body.paidAmount && Number(body.paidAmount) > 0) {
          return sendJson(res, 400, { error: 'Cannot set paidAmount directly without a verified transaction record.' });
        }
        const student = db.prepare('SELECT * FROM students WHERE id = ?').get(body.studentId);
        if (!student) return sendJson(res, 404, { error: 'Student not found.' });
        const id = generateId('fee');
        db.prepare(
          `INSERT INTO feeRecords (id, studentId, rollNumber, studentName, departmentId, academicYear, semester, totalFee, paidAmount, pendingAmount, dueDate, paymentStatus, lastVerifiedTransactionId, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'Unpaid', NULL, ?, ?)`
        ).run(id, student.id, student.rollNumber, student.name, student.departmentId, cleanString(body.academicYear), semester, totalFee, totalFee, body.dueDate, now, now);
        writeAuditLog(db, { entityType: 'feeRecord', entityId: id, action: 'CREATE', summary: `Created fee record ₹${totalFee} for ${student.rollNumber} (${body.academicYear} Sem ${semester})`, user });
        return sendJson(res, 201, db.prepare('SELECT fr.*, d.code as departmentCode FROM feeRecords fr JOIN departments d ON d.id = fr.departmentId WHERE fr.id = ?').get(id));
      }

      params = matchRoute(method, pathname, 'PUT', '/api/fee-records/:id');
      if (params) {
        if (!requireRoles(res, user, ['ao'])) return;
        const existing = db.prepare('SELECT * FROM feeRecords WHERE id = ?').get(params.id);
        if (!existing) return sendJson(res, 404, { error: 'Fee record not found.' });
        const body = await readBody(req);
        // SECURITY: Strictly block direct mutation of paidAmount or paymentStatus
        if (body.paidAmount !== undefined && Number(body.paidAmount) !== existing.paidAmount) {
          return sendJson(res, 400, { error: 'Paid amount can only change via a verified payment transaction.' });
        }
        if (body.paymentStatus !== undefined && body.paymentStatus !== existing.paymentStatus) {
          return sendJson(res, 400, { error: 'Payment status cannot be changed manually. Record a verified transaction instead.' });
        }
        const totalFee = body.totalFee !== undefined ? toNumber(body.totalFee) : existing.totalFee;
        const dueDate = isDateStr(body.dueDate) ? body.dueDate : existing.dueDate;
        if (!isPositiveNumber(totalFee) || totalFee < existing.paidAmount) {
          return sendJson(res, 400, { error: `totalFee must be >= already paid amount (₹${existing.paidAmount}).` });
        }
        const { pendingAmount, paymentStatus } = computeFeeStatus(totalFee, existing.paidAmount);
        db.prepare(
          `UPDATE feeRecords SET totalFee=?, pendingAmount=?, dueDate=?, paymentStatus=?, updatedAt=? WHERE id=?`
        ).run(totalFee, pendingAmount, dueDate, paymentStatus, now, existing.id);
        writeAuditLog(db, { entityType: 'feeRecord', entityId: existing.id, action: 'UPDATE', summary: `Updated total fee to ₹${totalFee} / due ${dueDate} for ${existing.rollNumber}`, user });
        return sendJson(res, 200, db.prepare('SELECT fr.*, d.code as departmentCode FROM feeRecords fr JOIN departments d ON d.id = fr.departmentId WHERE fr.id = ?').get(existing.id));
      }

      if (method === 'GET' && pathname === '/api/fee-transactions') {
        if (!requireRoles(res, user, ['ao', 'hod'])) return;
        const feeRecordId = query.get('feeRecordId');
        let sql = `SELECT ft.*, fr.rollNumber, fr.studentName, fr.academicYear, fr.semester, d.code as departmentCode
                   FROM feeTransactions ft
                   JOIN feeRecords fr ON fr.id = ft.feeRecordId
                   JOIN departments d ON d.id = ft.departmentId
                   WHERE 1=1`;
        const args = [];
        if (user.role === 'hod') { sql += ' AND ft.departmentId = ?'; args.push(user.departmentId); }
        if (feeRecordId) { sql += ' AND ft.feeRecordId = ?'; args.push(feeRecordId); }
        sql += ' ORDER BY ft.paidAt DESC';
        return sendJson(res, 200, db.prepare(sql).all(...args));
      }

      params = matchRoute(method, pathname, 'POST', '/api/fee-records/:id/payments');
      if (params) {
        if (!requireRoles(res, user, ['ao'])) return;
        const body = await readBody(req);
        const amount = toNumber(body.amount);
        const paymentMethod = cleanString(body.paymentMethod);
        const transactionRef = cleanString(body.transactionRef).toUpperCase();
        const confirmed = Boolean(body.verified);

        if (!confirmed) {
          return sendJson(res, 400, { error: 'Payment must be explicitly verified against a valid bank/receipt reference.' });
        }
        if (!isPositiveNumber(amount)) {
          return sendJson(res, 400, { error: 'Payment amount must be greater than zero.' });
        }
        if (!['UPI', 'NEFT/RTGS', 'Card', 'Demand Draft', 'Cash Receipt'].includes(paymentMethod)) {
          return sendJson(res, 400, { error: 'Invalid payment method.' });
        }
        if (!isNonEmptyString(transactionRef, 5, 60)) {
          return sendJson(res, 400, { error: 'A verified transaction reference (min 5 chars) is required.' });
        }

        const fee = db.prepare('SELECT * FROM feeRecords WHERE id = ?').get(params.id);
        if (!fee) return sendJson(res, 404, { error: 'Fee record not found.' });
        if (amount > fee.pendingAmount) {
          return sendJson(res, 400, { error: `Amount exceeds pending due of ₹${fee.pendingAmount}.` });
        }

        const txId = generateId('tx');
        const count = db.prepare('SELECT COUNT(*) as c FROM feeTransactions').get().c;
        const receiptNumber = `RCP-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
        const newPaid = Number((fee.paidAmount + amount).toFixed(2));
        const { pendingAmount, paymentStatus } = computeFeeStatus(fee.totalFee, newPaid);
        const paidAt = isDateStr(body.paidAt) ? `${body.paidAt}T12:00:00.000Z` : now;

        db.exec('BEGIN');
        try {
          db.prepare(
            `INSERT INTO feeTransactions (id, feeRecordId, studentId, departmentId, amount, paymentMethod, transactionRef, receiptNumber, verified, verifiedBy, verifiedByName, notes, paidAt, createdAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`
          ).run(txId, fee.id, fee.studentId, fee.departmentId, amount, paymentMethod, transactionRef, receiptNumber, user.id, user.name, cleanString(body.notes), paidAt, now);

          db.prepare(
            `UPDATE feeRecords SET paidAmount=?, pendingAmount=?, paymentStatus=?, lastVerifiedTransactionId=?, updatedAt=? WHERE id=?`
          ).run(newPaid, pendingAmount, paymentStatus, txId, now, fee.id);
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
        writeAuditLog(db, { entityType: 'feeTransaction', entityId: txId, action: 'VERIFY_PAYMENT', summary: `Verified ₹${amount} (${paymentMethod} ref ${transactionRef}) for ${fee.rollNumber} -> ${paymentStatus}`, user });
        return sendJson(res, 201, {
          transaction: db.prepare('SELECT * FROM feeTransactions WHERE id = ?').get(txId),
          feeRecord: db.prepare('SELECT fr.*, d.code as departmentCode FROM feeRecords fr JOIN departments d ON d.id = fr.departmentId WHERE fr.id = ?').get(fee.id),
        });
      }

      // ---------- COMPANIES ----------
      if (method === 'GET' && pathname === '/api/companies') {
        return sendJson(res, 200, db.prepare('SELECT * FROM companies ORDER BY name ASC').all());
      }

      if (method === 'POST' && pathname === '/api/companies') {
        if (!requireRoles(res, user, ['placement'])) return;
        const body = await readBody(req);
        const errors = assertFields(body, [
          ['name', (v) => isNonEmptyString(v, 2, 100), 'Required'],
          ['industry', (v) => isNonEmptyString(v, 2, 80), 'Required'],
          ['hrName', (v) => isNonEmptyString(v, 2, 100), 'Required'],
          ['hrEmail', isEmail, 'Valid email required'],
          ['hrPhone', isPhone, 'Valid phone required'],
          ['location', (v) => isNonEmptyString(v, 2, 100), 'Required'],
        ]);
        if (errors.length) return sendJson(res, 400, { error: errors.join('; ') });
        const id = generateId('cmp');
        db.prepare(
          `INSERT INTO companies (id, name, industry, website, hrName, hrEmail, hrPhone, location, description, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(id, cleanString(body.name), cleanString(body.industry), cleanString(body.website), cleanString(body.hrName), cleanString(body.hrEmail).toLowerCase(), cleanString(body.hrPhone), cleanString(body.location), cleanString(body.description), now, now);
        writeAuditLog(db, { entityType: 'company', entityId: id, action: 'CREATE', summary: `Added company ${body.name}`, user });
        return sendJson(res, 201, db.prepare('SELECT * FROM companies WHERE id = ?').get(id));
      }

      params = matchRoute(method, pathname, 'PUT', '/api/companies/:id');
      if (params) {
        if (!requireRoles(res, user, ['placement'])) return;
        const existing = db.prepare('SELECT * FROM companies WHERE id = ?').get(params.id);
        if (!existing) return sendJson(res, 404, { error: 'Company not found.' });
        const body = await readBody(req);
        const name = cleanString(body.name) || existing.name;
        db.prepare(
          `UPDATE companies SET name=?, industry=?, website=?, hrName=?, hrEmail=?, hrPhone=?, location=?, description=?, updatedAt=? WHERE id=?`
        ).run(
          name, cleanString(body.industry) || existing.industry,
          body.website !== undefined ? cleanString(body.website) : existing.website,
          cleanString(body.hrName) || existing.hrName,
          cleanString(body.hrEmail).toLowerCase() || existing.hrEmail,
          cleanString(body.hrPhone) || existing.hrPhone,
          cleanString(body.location) || existing.location,
          body.description !== undefined ? cleanString(body.description) : existing.description,
          now, params.id
        );
        db.prepare('UPDATE jobNotifications SET companyName=?, updatedAt=? WHERE companyId=?').run(name, now, params.id);
        db.prepare('UPDATE jobApplications SET companyName=?, updatedAt=? WHERE companyId=?').run(name, now, params.id);
        return sendJson(res, 200, db.prepare('SELECT * FROM companies WHERE id = ?').get(params.id));
      }

      params = matchRoute(method, pathname, 'DELETE', '/api/companies/:id');
      if (params) {
        if (!requireRoles(res, user, ['placement'])) return;
        db.prepare('DELETE FROM companies WHERE id = ?').run(params.id);
        writeAuditLog(db, { entityType: 'company', entityId: params.id, action: 'DELETE', summary: `Removed company ${params.id}`, user });
        return sendJson(res, 200, { ok: true });
      }

      // ---------- JOB NOTIFICATIONS ----------
      if (method === 'GET' && pathname === '/api/job-notifications') {
        const rows = db.prepare('SELECT * FROM jobNotifications ORDER BY createdAt DESC').all().map(mapJobRow);
        return sendJson(res, 200, rows);
      }

      if (method === 'POST' && pathname === '/api/job-notifications') {
        if (!requireRoles(res, user, ['placement'])) return;
        const body = await readBody(req);
        const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(body.companyId);
        if (!company) return sendJson(res, 404, { error: 'Selected company not found.' });
        const minCgpa = toNumber(body.minCgpa, 0);
        const maxBacklogs = toNumber(body.maxBacklogs, 0);
        const errors = assertFields({ ...body, minCgpa, maxBacklogs }, [
          ['jobRole', (v) => isNonEmptyString(v, 2, 120), 'Required'],
          ['description', (v) => isNonEmptyString(v, 5, 2000), 'Required'],
          ['eligibilityCriteria', (v) => isNonEmptyString(v, 4, 500), 'Required'],
          ['requiredSkills', (v) => isNonEmptyString(v, 2, 300), 'Required'],
          ['salaryPackage', (v) => isNonEmptyString(v, 2, 60), 'Required'],
          ['jobLocation', (v) => isNonEmptyString(v, 2, 100), 'Required'],
          ['applicationDeadline', isDateStr, 'Use YYYY-MM-DD'],
          ['minCgpa', (v) => Number.isFinite(v) && v >= 0 && v <= 10, 'Must be 0 to 10'],
          ['maxBacklogs', isNonNegativeInt, 'Must be >= 0'],
        ]);
        if (errors.length) return sendJson(res, 400, { error: errors.join('; ') });

        const eligibleDepts = Array.isArray(body.eligibleDepartments) && body.eligibleDepartments.length > 0
          ? body.eligibleDepartments
          : ['dept_cse', 'dept_ece'];
        const expiryDate = isDateStr(body.expiryDate) ? body.expiryDate : body.applicationDeadline;
        const status = ['Draft', 'Published', 'Closed'].includes(body.status) ? body.status : 'Published';
        const id = generateId('job');
        db.prepare(
          `INSERT INTO jobNotifications (id, companyId, companyName, jobRole, description, eligibilityCriteria, minCgpa, maxBacklogs, eligibleDepartments, requiredSkills, salaryPackage, jobLocation, applicationDeadline, expiryDate, status, createdBy, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(id, company.id, company.name, cleanString(body.jobRole), cleanString(body.description), cleanString(body.eligibilityCriteria), minCgpa, maxBacklogs, JSON.stringify(eligibleDepts), cleanString(body.requiredSkills), cleanString(body.salaryPackage), cleanString(body.jobLocation), body.applicationDeadline, expiryDate, status, user.id, now, now);
        writeAuditLog(db, { entityType: 'jobNotification', entityId: id, action: 'CREATE', summary: `Created job drive: ${company.name} - ${body.jobRole} (${status})`, user });
        return sendJson(res, 201, mapJobRow(db.prepare('SELECT * FROM jobNotifications WHERE id = ?').get(id)));
      }

      params = matchRoute(method, pathname, 'PUT', '/api/job-notifications/:id');
      if (params) {
        if (!requireRoles(res, user, ['placement'])) return;
        const existing = db.prepare('SELECT * FROM jobNotifications WHERE id = ?').get(params.id);
        if (!existing) return sendJson(res, 404, { error: 'Job notification not found.' });
        const body = await readBody(req);
        const minCgpa = body.minCgpa !== undefined ? toNumber(body.minCgpa) : existing.minCgpa;
        const maxBacklogs = body.maxBacklogs !== undefined ? toNumber(body.maxBacklogs) : existing.maxBacklogs;
        const eligibleDepartments = Array.isArray(body.eligibleDepartments) ? JSON.stringify(body.eligibleDepartments) : existing.eligibleDepartments;
        const status = ['Draft', 'Published', 'Closed'].includes(body.status) ? body.status : existing.status;
        db.prepare(
          `UPDATE jobNotifications SET jobRole=?, description=?, eligibilityCriteria=?, minCgpa=?, maxBacklogs=?, eligibleDepartments=?, requiredSkills=?, salaryPackage=?, jobLocation=?, applicationDeadline=?, expiryDate=?, status=?, updatedAt=? WHERE id=?`
        ).run(
          cleanString(body.jobRole) || existing.jobRole,
          cleanString(body.description) || existing.description,
          cleanString(body.eligibilityCriteria) || existing.eligibilityCriteria,
          minCgpa, maxBacklogs, eligibleDepartments,
          cleanString(body.requiredSkills) || existing.requiredSkills,
          cleanString(body.salaryPackage) || existing.salaryPackage,
          cleanString(body.jobLocation) || existing.jobLocation,
          isDateStr(body.applicationDeadline) ? body.applicationDeadline : existing.applicationDeadline,
          isDateStr(body.expiryDate) ? body.expiryDate : existing.expiryDate,
          status, now, existing.id
        );
        writeAuditLog(db, { entityType: 'jobNotification', entityId: existing.id, action: 'UPDATE', summary: `Updated job drive ${existing.companyName} - ${body.jobRole || existing.jobRole} (${status})`, user });
        return sendJson(res, 200, mapJobRow(db.prepare('SELECT * FROM jobNotifications WHERE id = ?').get(existing.id)));
      }

      params = matchRoute(method, pathname, 'DELETE', '/api/job-notifications/:id');
      if (params) {
        if (!requireRoles(res, user, ['placement'])) return;
        db.prepare('DELETE FROM jobNotifications WHERE id = ?').run(params.id);
        writeAuditLog(db, { entityType: 'jobNotification', entityId: params.id, action: 'DELETE', summary: `Deleted job notification ${params.id}`, user });
        return sendJson(res, 200, { ok: true });
      }

      // ---------- JOB APPLICATIONS ----------
      if (method === 'GET' && pathname === '/api/job-applications') {
        if (!requireRoles(res, user, ['placement', 'hod'])) return;
        const notificationId = query.get('notificationId');
        const statusFilter = query.get('status');
        let sql = `SELECT ja.*, d.code as departmentCode FROM jobApplications ja JOIN departments d ON d.id = ja.departmentId WHERE 1=1`;
        const args = [];
        if (user.role === 'hod') { sql += ' AND ja.departmentId = ?'; args.push(user.departmentId); }
        if (notificationId) { sql += ' AND ja.notificationId = ?'; args.push(notificationId); }
        if (statusFilter) { sql += ' AND ja.status = ?'; args.push(statusFilter); }
        sql += ' ORDER BY ja.updatedAt DESC';
        return sendJson(res, 200, db.prepare(sql).all(...args));
      }

      if (method === 'POST' && pathname === '/api/job-applications') {
        if (!requireRoles(res, user, ['placement'])) return;
        const body = await readBody(req);
        const job = db.prepare('SELECT * FROM jobNotifications WHERE id = ?').get(body.notificationId);
        if (!job) return sendJson(res, 404, { error: 'Job notification not found.' });
        const student = db.prepare('SELECT * FROM students WHERE id = ?').get(body.studentId);
        if (!student) return sendJson(res, 404, { error: 'Student not found.' });

        const eligibleDepts = parseJsonArray(job.eligibleDepartments);
        if (!eligibleDepts.includes(student.departmentId)) {
          return sendJson(res, 400, { error: `Student department is not eligible for ${job.companyName} - ${job.jobRole}.` });
        }
        if (student.cgpa < job.minCgpa) {
          return sendJson(res, 400, { error: `Student CGPA (${student.cgpa}) is below required minimum (${job.minCgpa}).` });
        }
        if (student.backlogs > job.maxBacklogs) {
          return sendJson(res, 400, { error: `Student has ${student.backlogs} backlogs (max allowed: ${job.maxBacklogs}).` });
        }
        const id = generateId('app');
        db.prepare(
          `INSERT INTO jobApplications (id, notificationId, companyId, companyName, jobRole, studentId, rollNumber, studentName, departmentId, cgpa, status, remarks, appliedAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Registered', ?, ?, ?)`
        ).run(id, job.id, job.companyId, job.companyName, job.jobRole, student.id, student.rollNumber, student.name, student.departmentId, student.cgpa, cleanString(body.remarks), now, now);
        writeAuditLog(db, { entityType: 'jobApplication', entityId: id, action: 'REGISTER', summary: `Registered ${student.rollNumber} for ${job.companyName} - ${job.jobRole}`, user });
        return sendJson(res, 201, db.prepare('SELECT ja.*, d.code as departmentCode FROM jobApplications ja JOIN departments d ON d.id = ja.departmentId WHERE ja.id = ?').get(id));
      }

      params = matchRoute(method, pathname, 'PATCH', '/api/job-applications/:id');
      if (params) {
        if (!requireRoles(res, user, ['placement'])) return;
        const existing = db.prepare('SELECT * FROM jobApplications WHERE id = ?').get(params.id);
        if (!existing) return sendJson(res, 404, { error: 'Application not found.' });
        const body = await readBody(req);
        if (!['Registered', 'Shortlisted', 'Selected', 'Rejected'].includes(body.status)) {
          return sendJson(res, 400, { error: 'Invalid application status.' });
        }
        db.prepare('UPDATE jobApplications SET status=?, remarks=?, updatedAt=? WHERE id=?').run(
          body.status, body.remarks !== undefined ? cleanString(body.remarks) : existing.remarks, now, existing.id
        );
        writeAuditLog(db, { entityType: 'jobApplication', entityId: existing.id, action: 'STATUS', summary: `${existing.rollNumber} (${existing.companyName}) -> ${body.status}`, user });
        return sendJson(res, 200, db.prepare('SELECT ja.*, d.code as departmentCode FROM jobApplications ja JOIN departments d ON d.id = ja.departmentId WHERE ja.id = ?').get(existing.id));
      }

      params = matchRoute(method, pathname, 'DELETE', '/api/job-applications/:id');
      if (params) {
        if (!requireRoles(res, user, ['placement'])) return;
        db.prepare('DELETE FROM jobApplications WHERE id = ?').run(params.id);
        return sendJson(res, 200, { ok: true });
      }

      // ---------- ANNOUNCEMENTS ----------
      if (method === 'GET' && pathname === '/api/announcements') {
        const rows = db.prepare('SELECT * FROM announcements ORDER BY createdAt DESC').all().map(mapAnnouncementRow);
        return sendJson(res, 200, rows);
      }

      if (method === 'POST' && pathname === '/api/announcements') {
        if (!requireRoles(res, user, ['placement', 'hod'])) return;
        const body = await readBody(req);
        if (!isNonEmptyString(body.title, 3, 160) || !isNonEmptyString(body.message, 5, 2000) || !isDateStr(body.expiryDate)) {
          return sendJson(res, 400, { error: 'Title, message, and valid expiryDate are required.' });
        }
        const category = ['Placement', 'Academic', 'Fee', 'Urgent', 'General'].includes(body.category) ? body.category : 'General';
        const priority = ['Normal', 'High', 'Critical'].includes(body.priority) ? body.priority : 'Normal';
        const targetRoles = Array.isArray(body.targetRoles) && body.targetRoles.length > 0 ? body.targetRoles : ['hod', 'faculty', 'ao', 'placement'];
        const id = generateId('ann');
        db.prepare(
          `INSERT INTO announcements (id, title, message, category, priority, targetRoles, expiryDate, published, createdBy, createdByName, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(id, cleanString(body.title), cleanString(body.message), category, priority, JSON.stringify(targetRoles), body.expiryDate, body.published === false ? 0 : 1, user.id, user.name, now, now);
        writeAuditLog(db, { entityType: 'announcement', entityId: id, action: 'CREATE', summary: `Published announcement: ${body.title}`, user });
        return sendJson(res, 201, mapAnnouncementRow(db.prepare('SELECT * FROM announcements WHERE id = ?').get(id)));
      }

      params = matchRoute(method, pathname, 'PUT', '/api/announcements/:id');
      if (params) {
        if (!requireRoles(res, user, ['placement', 'hod'])) return;
        const existing = db.prepare('SELECT * FROM announcements WHERE id = ?').get(params.id);
        if (!existing) return sendJson(res, 404, { error: 'Announcement not found.' });
        const body = await readBody(req);
        db.prepare(
          `UPDATE announcements SET title=?, message=?, category=?, priority=?, targetRoles=?, expiryDate=?, published=?, updatedAt=? WHERE id=?`
        ).run(
          cleanString(body.title) || existing.title,
          cleanString(body.message) || existing.message,
          ['Placement', 'Academic', 'Fee', 'Urgent', 'General'].includes(body.category) ? body.category : existing.category,
          ['Normal', 'High', 'Critical'].includes(body.priority) ? body.priority : existing.priority,
          Array.isArray(body.targetRoles) ? JSON.stringify(body.targetRoles) : existing.targetRoles,
          isDateStr(body.expiryDate) ? body.expiryDate : existing.expiryDate,
          body.published !== undefined ? (body.published ? 1 : 0) : existing.published,
          now, existing.id
        );
        return sendJson(res, 200, mapAnnouncementRow(db.prepare('SELECT * FROM announcements WHERE id = ?').get(existing.id)));
      }

      params = matchRoute(method, pathname, 'DELETE', '/api/announcements/:id');
      if (params) {
        if (!requireRoles(res, user, ['placement', 'hod'])) return;
        db.prepare('DELETE FROM announcements WHERE id = ?').run(params.id);
        return sendJson(res, 200, { ok: true });
      }

      // ---------- ANALYTICS (100% real DB aggregations) ----------
      if (method === 'GET' && pathname === '/api/analytics/hod') {
        if (!requireRoles(res, user, ['hod'])) return;
        const deptId = user.departmentId;
        const totalStudents = db.prepare('SELECT COUNT(*) as c FROM students WHERE departmentId = ?').get(deptId).c;
        const totalFaculty = db.prepare('SELECT COUNT(*) as c FROM faculty WHERE departmentId = ?').get(deptId).c;

        const staffAttStats = db.prepare(
          `SELECT COUNT(*) as total, SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present,
                  SUM(CASE WHEN status = 'Leave' THEN 1 ELSE 0 END) as onLeave
           FROM staffAttendance WHERE departmentId = ?`
        ).get(deptId);
        const staffAttendancePct = staffAttStats.total > 0 ? Math.round((staffAttStats.present / staffAttStats.total) * 100) : 0;

        const stuAttStats = db.prepare(
          `SELECT COUNT(*) as total, SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present
           FROM studentAttendance WHERE departmentId = ?`
        ).get(deptId);
        const studentAttendancePct = stuAttStats.total > 0 ? Math.round((stuAttStats.present / stuAttStats.total) * 100) : 0;

        const syllabusAvg = db.prepare('SELECT AVG(completionPercentage) as avgPct FROM subjects WHERE departmentId = ?').get(deptId).avgPct;
        const subjectPerformance = db.prepare(
          `SELECT s.id, s.code, s.name, s.completionPercentage,
                  COUNT(sa.id) as totalClasses,
                  SUM(CASE WHEN sa.status = 'Present' THEN 1 ELSE 0 END) as presentCount
           FROM subjects s
           LEFT JOIN studentAttendance sa ON sa.subjectId = s.id
           WHERE s.departmentId = ?
           GROUP BY s.id
           ORDER BY s.code ASC`
        ).all(deptId).map((r) => ({
          code: r.code,
          name: r.name,
          syllabusCompletion: Math.round(r.completionPercentage || 0),
          attendancePct: r.totalClasses > 0 ? Math.round((r.presentCount / r.totalClasses) * 100) : 0,
        }));

        const dailyStudentTrend = db.prepare(
          `SELECT date, COUNT(*) as total, SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present
           FROM studentAttendance WHERE departmentId = ?
           GROUP BY date ORDER BY date ASC LIMIT 14`
        ).all(deptId).map((r) => ({
          date: r.date.slice(5),
          percentage: r.total > 0 ? Math.round((r.present / r.total) * 100) : 0,
          present: r.present,
          absent: r.total - r.present,
        }));

        const placementSelected = db.prepare(
          `SELECT COUNT(DISTINCT studentId) as c FROM jobApplications WHERE departmentId = ? AND status = 'Selected'`
        ).get(deptId).c;

        const recentAbsent = db.prepare(
          `SELECT sa.date, st.rollNumber, st.name as studentName, sub.code as subjectCode
           FROM studentAttendance sa
           JOIN students st ON st.id = sa.studentId
           JOIN subjects sub ON sub.id = sa.subjectId
           WHERE sa.departmentId = ? AND sa.status = 'Absent'
           ORDER BY sa.date DESC LIMIT 8`
        ).all(deptId);

        return sendJson(res, 200, {
          totalStudents, totalFaculty, staffAttendancePct, studentAttendancePct,
          avgSyllabusCompletion: Math.round(syllabusAvg || 0),
          placementSelected,
          subjectPerformance, dailyStudentTrend, recentAbsent,
        });
      }

      if (method === 'GET' && pathname === '/api/analytics/faculty') {
        if (!requireRoles(res, user, ['faculty', 'hod'])) return;
        const mySubjects = db.prepare('SELECT * FROM subjects WHERE departmentId = ? AND (facultyUserId = ? OR ? = \'hod\') ORDER BY code ASC').all(user.departmentId, user.id, user.role);
        const avgSyllabus = mySubjects.length > 0
          ? Math.round(mySubjects.reduce((s, r) => s + Number(r.completionPercentage || 0), 0) / mySubjects.length)
          : 0;
        const myAtt = db.prepare(
          `SELECT COUNT(*) as total, SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present,
                  SUM(CASE WHEN status = 'Leave' THEN 1 ELSE 0 END) as leaves
           FROM staffAttendance WHERE departmentId = ? AND facultyUserId = ?`
        ).get(user.departmentId, user.id);
        const myAttendancePct = myAtt.total > 0 ? Math.round((myAtt.present / myAtt.total) * 100) : 0;
        const totalStudents = db.prepare('SELECT COUNT(*) as c FROM students WHERE departmentId = ?').get(user.departmentId).c;
        const recentReports = db.prepare(
          `SELECT sr.*, s.code as subjectCode, s.name as subjectName
           FROM syllabusReports sr JOIN subjects s ON s.id = sr.subjectId
           WHERE sr.departmentId = ? ORDER BY sr.createdAt DESC LIMIT 5`
        ).all(user.departmentId);
        return sendJson(res, 200, {
          assignedSubjectsCount: mySubjects.length,
          avgSyllabusCompletion: avgSyllabus,
          myAttendancePct,
          myTotalDays: myAtt.total,
          myPresentDays: myAtt.present || 0,
          myLeaves: myAtt.leaves || 0,
          departmentStudents: totalStudents,
          subjects: mySubjects,
          recentReports,
        });
      }

      if (method === 'GET' && pathname === '/api/analytics/ao') {
        if (!requireRoles(res, user, ['ao'])) return;
        const totals = db.prepare(
          `SELECT COALESCE(SUM(totalFee), 0) as totalFees,
                  COALESCE(SUM(paidAmount), 0) as totalCollected,
                  COALESCE(SUM(pendingAmount), 0) as totalPending,
                  COUNT(*) as totalRecords,
                  SUM(CASE WHEN paymentStatus = 'Paid' THEN 1 ELSE 0 END) as paidCount,
                  SUM(CASE WHEN paymentStatus = 'Partial' THEN 1 ELSE 0 END) as partialCount,
                  SUM(CASE WHEN paymentStatus = 'Unpaid' THEN 1 ELSE 0 END) as unpaidCount
           FROM feeRecords`
        ).get();
        const deptBreakdown = db.prepare(
          `SELECT d.code as department,
                  COALESCE(SUM(fr.totalFee), 0) as totalFees,
                  COALESCE(SUM(fr.paidAmount), 0) as collected,
                  COALESCE(SUM(fr.pendingAmount), 0) as pending
           FROM departments d
           LEFT JOIN feeRecords fr ON fr.departmentId = d.id
           GROUP BY d.id ORDER BY d.code ASC`
        ).all();
        const methodBreakdown = db.prepare(
          `SELECT paymentMethod, COUNT(*) as count, COALESCE(SUM(amount), 0) as amount
           FROM feeTransactions GROUP BY paymentMethod ORDER BY amount DESC`
        ).all();
        const txCount = db.prepare('SELECT COUNT(*) as c FROM feeTransactions').get().c;
        return sendJson(res, 200, {
          ...totals,
          collectionRate: totals.totalFees > 0 ? Math.round((totals.totalCollected / totals.totalFees) * 100) : 0,
          totalTransactions: txCount,
          deptBreakdown,
          methodBreakdown,
        });
      }

      if (method === 'GET' && pathname === '/api/analytics/placement') {
        if (!requireRoles(res, user, ['placement'])) return;
        const totalCompanies = db.prepare('SELECT COUNT(*) as c FROM companies').get().c;
        const totalJobs = db.prepare('SELECT COUNT(*) as c FROM jobNotifications').get().c;
        const activeJobs = db.prepare("SELECT COUNT(*) as c FROM jobNotifications WHERE status = 'Published'").get().c;
        const statusCounts = db.prepare(
          `SELECT status, COUNT(*) as c FROM jobApplications GROUP BY status`
        ).all();
        const countMap = Object.fromEntries(statusCounts.map((r) => [r.status, r.c]));
        const totalRegistrations = statusCounts.reduce((s, r) => s + r.c, 0);
        const byCompany = db.prepare(
          `SELECT companyName,
                  COUNT(*) as registered,
                  SUM(CASE WHEN status = 'Shortlisted' THEN 1 ELSE 0 END) as shortlisted,
                  SUM(CASE WHEN status = 'Selected' THEN 1 ELSE 0 END) as selected
           FROM jobApplications GROUP BY companyName ORDER BY registered DESC`
        ).all();
        const activeAnnouncements = db.prepare('SELECT COUNT(*) as c FROM announcements WHERE published = 1').get().c;
        return sendJson(res, 200, {
          totalCompanies,
          totalJobs,
          activeJobs,
          totalRegistrations,
          shortlisted: countMap.Shortlisted || 0,
          selected: countMap.Selected || 0,
          rejected: countMap.Rejected || 0,
          pendingReview: countMap.Registered || 0,
          activeAnnouncements,
          byCompany,
        });
      }

      return sendJson(res, 404, { error: `API endpoint not found: ${method} ${pathname}` });
    }

    // ---------- Static Frontend (Production) ----------
    if (fs.existsSync(DIST_DIR)) {
      const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    return handleError(res, err);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`SICMS API Server running at http://${HOST}:${PORT}`);
});
