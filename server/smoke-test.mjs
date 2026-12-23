/**
 * Automated end-to-end API, RBAC, security, persistence, and transaction smoke test.
 * Run against a live server: npm run test:api
 */
import assert from 'node:assert/strict';

const BASE = process.env.TEST_API_BASE || 'http://127.0.0.1:4000/api';

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, json, text };
}

async function login(email, password) {
  const res = await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200, `Login failed for ${email}: ${res.text}`);
  assert.ok(res.json.token, 'Missing token');
  return { token: res.json.token, user: res.json.user };
}

async function run() {
  console.log('1. Health check...');
  const h = await req('/health');
  assert.equal(h.status, 200);
  assert.equal(h.json.status, 'ok');

  console.log('2. Unauthenticated access must return 401...');
  assert.equal((await req('/students')).status, 401);
  assert.equal((await req('/fee-records')).status, 401);

  console.log('3. Login all 4 roles...');
  const hod = await login('hod.cse@sicms.edu', 'Campus@2026');
  const fac = await login('faculty.cse@sicms.edu', 'Campus@2026');
  const ao = await login('ao@sicms.edu', 'Campus@2026');
  const plc = await login('placement@sicms.edu', 'Campus@2026');
  assert.equal(hod.user.role, 'hod');
  assert.equal(fac.user.role, 'faculty');
  assert.equal(ao.user.role, 'ao');
  assert.equal(plc.user.role, 'placement');

  console.log('4. Reject bad password...');
  assert.equal((await req('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'hod.cse@sicms.edu', password: 'wrong' }),
  })).status, 401);

  console.log('5. Enforce RBAC & department boundaries (403)...');
  // Faculty cannot read fee records
  assert.equal((await req('/fee-records', { headers: { Authorization: `Bearer ${fac.token}` } })).status, 403);
  // Faculty cannot create students
  assert.equal((await req('/students', {
    method: 'POST',
    headers: { Authorization: `Bearer ${fac.token}` },
    body: JSON.stringify({ rollNumber: 'X1', name: 'Bad' }),
  })).status, 403);
  // Placement cannot create fee records
  assert.equal((await req('/fee-records', {
    method: 'POST',
    headers: { Authorization: `Bearer ${plc.token}` },
    body: JSON.stringify({ studentId: 'stu_1', totalFee: 50000 }),
  })).status, 403);
  // HOD cannot create staff in another dept (dept_ece)
  assert.equal((await req('/faculty', {
    method: 'POST',
    headers: { Authorization: `Bearer ${hod.token}` },
    body: JSON.stringify({
      staffId: 'ECE-T99', name: 'Cross Dept', departmentId: 'dept_ece',
      designation: 'Prof', email: 'cross@sicms.edu', phone: '+91 90000 00000',
      employmentType: 'Permanent', joiningDate: '2026-01-01', qualification: 'M.Tech', specialization: 'VLSI',
    }),
  })).status, 403);
  // AO cannot mark fee as Paid directly without verified transaction
  assert.equal((await req('/fee-records/fee_5', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${ao.token}` },
    body: JSON.stringify({ paymentStatus: 'Paid' }),
  })).status, 400);
  // AO cannot pay without verified=true
  assert.equal((await req('/fee-records/fee_5/payments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${ao.token}` },
    body: JSON.stringify({ amount: 1000, paymentMethod: 'UPI', transactionRef: 'UNVERIFIED1', verified: false }),
  })).status, 400);

  console.log('6. Test HOD CRUD & cleanup (student + duplicate check)...');
  const roll = `26TEST${Date.now().toString().slice(-4)}`;
  const createStu = await req('/students', {
    method: 'POST',
    headers: { Authorization: `Bearer ${hod.token}` },
    body: JSON.stringify({
      rollNumber: roll, name: 'Test Student', departmentId: 'dept_cse', academicYear: '2026-27',
      year: 2, semester: 4, section: 'A', email: `${roll.toLowerCase()}@student.sicms.edu`,
      phone: '+91 91234 56789', guardianPhone: '+91 91234 56780', cgpa: 8.5, backlogs: 0, skills: 'SQL, React',
    }),
  });
  assert.equal(createStu.status, 201, createStu.text);
  const stuId = createStu.json.id;
  // Duplicate roll number rejected with 409
  const dupStu = await req('/students', {
    method: 'POST',
    headers: { Authorization: `Bearer ${hod.token}` },
    body: JSON.stringify({
      rollNumber: roll, name: 'Dup Student', departmentId: 'dept_cse', academicYear: '2026-27',
      year: 2, semester: 4, section: 'A', email: `dup${roll.toLowerCase()}@student.sicms.edu`,
      phone: '+91 91234 56789', guardianPhone: '+91 91234 56780', cgpa: 8.5, backlogs: 0,
    }),
  });
  assert.equal(dupStu.status, 409);
  // Cleanup
  assert.equal((await req(`/students/${stuId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${hod.token}` } })).status, 200);

  console.log('7. Verify analytics endpoints return live data...');
  const hodAn = await req('/analytics/hod', { headers: { Authorization: `Bearer ${hod.token}` } });
  assert.equal(hodAn.status, 200);
  assert.ok(hodAn.json.totalStudents > 0);
  assert.ok(hodAn.json.totalFaculty > 0);

  const facAn = await req('/analytics/faculty', { headers: { Authorization: `Bearer ${fac.token}` } });
  assert.equal(facAn.status, 200);
  assert.ok(facAn.json.assignedSubjectsCount > 0);

  const aoAn = await req('/analytics/ao', { headers: { Authorization: `Bearer ${ao.token}` } });
  assert.equal(aoAn.status, 200);
  assert.ok(aoAn.json.totalFees > 0);

  const plcAn = await req('/analytics/placement', { headers: { Authorization: `Bearer ${plc.token}` } });
  assert.equal(plcAn.status, 200);
  assert.ok(plcAn.json.totalCompanies > 0);

  console.log('8. Test logout invalidates token...');
  const temp = await login('hod.cse@sicms.edu', 'Campus@2026');
  assert.equal((await req('/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${temp.token}` } })).status, 200);
  assert.equal((await req('/auth/me', { headers: { Authorization: `Bearer ${temp.token}` } })).status, 401);

  console.log('ALL API SMOKE TESTS PASSED!');
}

run().catch((err) => {
  console.error('SMOKE TEST FAILED:', err);
  process.exit(1);
});
