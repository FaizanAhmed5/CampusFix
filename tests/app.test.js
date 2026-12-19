// Automated test cases for the Campus Complaint & Maintenance Management System.
// Run with:  npm test
// Each test runs against a fresh temporary SQLite database.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { open } = require('../src/db');
const { seed } = require('../src/seed');
const { createApp } = require('../src/app');

let server; let base; let db; let dbFile;

before(async () => {
  dbFile = path.join(os.tmpdir(), `campusfix-test-${process.pid}-${Date.now()}.db`);
  db = open(dbFile);
  seed(db, { demo: false }); // categories + admin only
  server = createApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  db.close();
  try { fs.unlinkSync(dbFile); } catch { /* ignore */ }
});

// Minimal HTTP client that keeps a session cookie
function client() {
  let cookie = '';
  const req = async (method, url, form) => {
    const res = await fetch(base + url, {
      method,
      redirect: 'manual',
      headers: {
        ...(cookie ? { cookie } : {}),
        ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
      },
      body: form ? new URLSearchParams(form).toString() : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: res.status, location: res.headers.get('location'), text: await res.text() };
  };
  return { get: (u) => req('GET', u), post: (u, f) => req('POST', u, f) };
}

async function loginAs(email, password) {
  const c = client();
  const r = await c.post('/login', { email, password });
  return { c, r };
}

const STUDENT = { name: 'Test Student', email: 'test.student@cuisahiwal.edu.pk', reg_no: 'FA23-BSE-099', department: 'Software Engineering', password: 'secret12', confirm: 'secret12' };

test('TC-01 (positive): student can register and sign in', async () => {
  const c = client();
  const reg = await c.post('/register', STUDENT);
  assert.equal(reg.status, 302);
  assert.equal(reg.location, '/login');

  const { r } = await loginAs(STUDENT.email, STUDENT.password);
  assert.equal(r.status, 302);
  assert.equal(r.location, '/student/dashboard');
});

test('TC-02 (positive): student submits a complaint and it is stored as Pending', async () => {
  const { c } = await loginAs(STUDENT.email, STUDENT.password);
  const cat = db.prepare("SELECT id FROM categories WHERE name = 'Internet'").get();
  const r = await c.post('/student/complaints', {
    title: 'Wi-Fi not working in Lab 2', category_id: cat.id, location: 'Computer Lab 2',
    priority: 'High', description: 'No Wi-Fi signal in Lab 2 since this morning.',
  });
  assert.equal(r.status, 302);
  assert.match(r.location, /^\/student\/complaints\/\d+$/);

  const row = db.prepare('SELECT * FROM complaints ORDER BY id DESC LIMIT 1').get();
  assert.equal(row.status, 'Pending');
  assert.equal(row.ref_no, `CMP-${String(row.id).padStart(4, '0')}`);

  const page = await c.get(r.location);
  assert.equal(page.status, 200);
  assert.match(page.text, /Wi-Fi not working in Lab 2/);
});

test('TC-03 (positive): admin updates complaint status with a remark and history is recorded', async () => {
  const { c } = await loginAs('admin@cuisahiwal.edu.pk', 'admin123');
  const complaint = db.prepare('SELECT id FROM complaints ORDER BY id DESC LIMIT 1').get();
  const r = await c.post(`/admin/complaints/${complaint.id}/status`, { status: 'Resolved', remark: 'Access point replaced.' });
  assert.equal(r.status, 302);

  const row = db.prepare('SELECT status, resolved_at FROM complaints WHERE id = ?').get(complaint.id);
  assert.equal(row.status, 'Resolved');
  assert.ok(row.resolved_at, 'resolved_at should be set');
  const last = db.prepare('SELECT * FROM complaint_updates WHERE complaint_id = ? ORDER BY id DESC LIMIT 1').get(complaint.id);
  assert.equal(last.old_status, 'Pending');
  assert.equal(last.new_status, 'Resolved');
  assert.equal(last.remark, 'Access point replaced.');
});

test('TC-04 (positive): admin summary report shows correct totals', async () => {
  const { c } = await loginAs('admin@cuisahiwal.edu.pk', 'admin123');
  const r = await c.get('/admin/summary');
  assert.equal(r.status, 200);
  assert.match(r.text, /Complaint summary report/);
  assert.match(r.text, /100%/); // 1 of 1 complaints resolved
  const csv = await c.get('/admin/export.csv');
  assert.equal(csv.status, 200);
  assert.match(csv.text, /CMP-0001/);
});

test('TC-05 (negative): login with a wrong password is rejected', async () => {
  const { r } = await loginAs('admin@cuisahiwal.edu.pk', 'wrong-password');
  assert.equal(r.status, 401);
  assert.match(r.text, /Invalid email or password/);
});

test('TC-06 (negative): complaint with empty title and short description is rejected', async () => {
  const { c } = await loginAs(STUDENT.email, STUDENT.password);
  const before = db.prepare('SELECT COUNT(*) AS n FROM complaints').get().n;
  const r = await c.post('/student/complaints', { title: '', category_id: 1, location: 'Lab 1', priority: 'Low', description: 'short' });
  assert.equal(r.status, 400);
  assert.match(r.text, /Title must be between 5 and 100 characters/);
  assert.match(r.text, /Description must be between 10 and 1000 characters/);
  const afterCount = db.prepare('SELECT COUNT(*) AS n FROM complaints').get().n;
  assert.equal(afterCount, before, 'no complaint should be inserted');
});

test('TC-07 (negative): a student cannot open admin pages', async () => {
  const { c } = await loginAs(STUDENT.email, STUDENT.password);
  const r = await c.get('/admin/dashboard');
  assert.equal(r.status, 403);
  const anon = await client().get('/admin/dashboard');
  assert.equal(anon.status, 302);
  assert.equal(anon.location, '/login');
});

test('TC-08 (negative): duplicate registration and resolving without a remark are rejected', async () => {
  const dup = await client().post('/register', STUDENT);
  assert.equal(dup.status, 400);
  assert.match(dup.text, /already exists/);

  const { c } = await loginAs('admin@cuisahiwal.edu.pk', 'admin123');
  const id = db.prepare('SELECT id FROM complaints ORDER BY id DESC LIMIT 1').get().id;
  const r = await c.post(`/admin/complaints/${id}/status`, { status: 'Rejected', remark: '' });
  assert.equal(r.status, 400);
  assert.match(r.text, /remark \(at least 5 characters\) is required/);
});
