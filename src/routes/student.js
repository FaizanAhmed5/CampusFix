// MODULE 2 — Complaint Submission & Tracking (Student)
const express = require('express');
const { requireRole } = require('../middleware');
const { refNo } = require('../seed');
const { STATUSES, PRIORITIES } = require('../constants');

const router = express.Router();
router.use(requireRole('student'));

function counts(db, studentId) {
  const rows = db.prepare('SELECT status, COUNT(*) AS n FROM complaints WHERE student_id = ? GROUP BY status').all(studentId);
  const c = { total: 0, Pending: 0, 'In Progress': 0, Resolved: 0, Rejected: 0 };
  for (const r of rows) { c[r.status] = r.n; c.total += r.n; }
  return c;
}

const LIST_SQL = `
  SELECT c.*, cat.name AS category, cat.icon AS category_icon
  FROM complaints c JOIN categories cat ON cat.id = c.category_id`;

router.get('/dashboard', (req, res) => {
  const db = req.app.locals.db;
  const uid = req.session.user.id;
  const recent = db.prepare(`${LIST_SQL} WHERE c.student_id = ? ORDER BY c.created_at DESC, c.id DESC LIMIT 5`).all(uid);
  const activity = db.prepare(`
    SELECT u.*, c.ref_no, c.title, c.id AS cid FROM complaint_updates u
    JOIN complaints c ON c.id = u.complaint_id
    WHERE c.student_id = ? AND u.updated_by != ?
    ORDER BY u.created_at DESC, u.id DESC LIMIT 5`).all(uid, uid);
  res.render('student/dashboard', { title: 'Dashboard', stats: counts(db, uid), recent, activity });
});

router.get('/complaints', (req, res) => {
  const db = req.app.locals.db;
  const uid = req.session.user.id;
  const status = STATUSES.includes(req.query.status) ? req.query.status : '';
  const q = String(req.query.q || '').trim();
  let sql = `${LIST_SQL} WHERE c.student_id = ?`;
  const params = [uid];
  if (status) { sql += ' AND c.status = ?'; params.push(status); }
  if (q) { sql += ' AND (c.title LIKE ? OR c.ref_no LIKE ? OR c.location LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  sql += ' ORDER BY c.created_at DESC, c.id DESC';
  const complaints = db.prepare(sql).all(...params);
  res.render('student/complaints', { title: 'My Complaints', complaints, filters: { status, q }, stats: counts(db, uid) });
});

router.get('/complaints/new', (req, res) => {
  const categories = req.app.locals.db.prepare('SELECT * FROM categories ORDER BY id').all();
  res.render('student/new', { title: 'New Complaint', categories, errors: [], form: { priority: 'Medium' } });
});

router.post('/complaints', (req, res) => {
  const db = req.app.locals.db;
  const categories = db.prepare('SELECT * FROM categories ORDER BY id').all();
  const form = {
    title: String(req.body.title || '').trim(),
    category_id: Number(req.body.category_id),
    location: String(req.body.location || '').trim(),
    priority: String(req.body.priority || ''),
    description: String(req.body.description || '').trim(),
  };
  const errors = [];
  if (form.title.length < 5 || form.title.length > 100) errors.push('Title must be between 5 and 100 characters.');
  if (!categories.some((c) => c.id === form.category_id)) errors.push('Please select a valid category.');
  if (form.location.length < 2) errors.push('Location is required (e.g. Room C-12, Lab 3).');
  if (!PRIORITIES.includes(form.priority)) errors.push('Please select a priority.');
  if (form.description.length < 10 || form.description.length > 1000) errors.push('Description must be between 10 and 1000 characters.');
  if (errors.length) return res.status(400).render('student/new', { title: 'New Complaint', categories, errors, form });

  const uid = req.session.user.id;
  db.exec('BEGIN');
  let id;
  try {
    id = Number(db.prepare(`INSERT INTO complaints (student_id, category_id, title, description, location, priority)
                            VALUES (?, ?, ?, ?, ?, ?)`)
      .run(uid, form.category_id, form.title, form.description, form.location, form.priority).lastInsertRowid);
    db.prepare('UPDATE complaints SET ref_no = ? WHERE id = ?').run(refNo(id), id);
    db.prepare(`INSERT INTO complaint_updates (complaint_id, updated_by, old_status, new_status, remark)
                VALUES (?, ?, NULL, 'Pending', 'Complaint submitted by student.')`).run(id, uid);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  req.flash('success', `Complaint ${refNo(id)} submitted successfully. You can track its status here.`);
  res.redirect(`/student/complaints/${id}`);
});

router.get('/complaints/:id', (req, res) => {
  const db = req.app.locals.db;
  const complaint = db.prepare(`${LIST_SQL} WHERE c.id = ? AND c.student_id = ?`).get(Number(req.params.id), req.session.user.id);
  if (!complaint) {
    return res.status(404).render('error', { title: 'Not found', code: 404, message: 'Complaint not found.' });
  }
  const timeline = db.prepare(`
    SELECT u.*, us.name AS by_name, us.role AS by_role FROM complaint_updates u
    JOIN users us ON us.id = u.updated_by WHERE u.complaint_id = ? ORDER BY u.created_at, u.id`).all(complaint.id);
  res.render('student/view', { title: complaint.ref_no, complaint, timeline });
});

module.exports = router;
