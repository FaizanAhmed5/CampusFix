// MODULE 3 — Complaint Administration & Summary Reporting (Admin)
const express = require('express');
const { requireRole } = require('../middleware');
const { STATUSES, PRIORITIES } = require('../constants');

const router = express.Router();
router.use(requireRole('admin'));

const LIST_SQL = `
  SELECT c.*, cat.name AS category, cat.icon AS category_icon,
         u.name AS student_name, u.reg_no AS student_reg, u.email AS student_email
  FROM complaints c
  JOIN categories cat ON cat.id = c.category_id
  JOIN users u ON u.id = c.student_id`;

function statusCounts(db, where = '', params = []) {
  const rows = db.prepare(`SELECT status, COUNT(*) AS n FROM complaints c ${where} GROUP BY status`).all(...params);
  const c = { total: 0, Pending: 0, 'In Progress': 0, Resolved: 0, Rejected: 0 };
  for (const r of rows) { c[r.status] = r.n; c.total += r.n; }
  return c;
}

function buildFilters(query) {
  const f = {
    status: STATUSES.includes(query.status) ? query.status : '',
    priority: PRIORITIES.includes(query.priority) ? query.priority : '',
    category: Number(query.category) || '',
    q: String(query.q || '').trim(),
  };
  const where = [];
  const params = [];
  if (f.status) { where.push('c.status = ?'); params.push(f.status); }
  if (f.priority) { where.push('c.priority = ?'); params.push(f.priority); }
  if (f.category) { where.push('c.category_id = ?'); params.push(f.category); }
  if (f.q) {
    where.push('(c.title LIKE ? OR c.ref_no LIKE ? OR c.location LIKE ? OR u.name LIKE ? OR u.reg_no LIKE ?)');
    params.push(...Array(5).fill(`%${f.q}%`));
  }
  return { f, sql: where.length ? ` WHERE ${where.join(' AND ')}` : '', params };
}

// ---------- Dashboard ----------
router.get('/dashboard', (req, res) => {
  const db = req.app.locals.db;
  const stats = statusCounts(db);
  const urgent = db.prepare(`${LIST_SQL} WHERE c.status IN ('Pending','In Progress')
    ORDER BY CASE c.priority WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END, c.created_at LIMIT 6`).all();
  const byCategory = db.prepare(`SELECT cat.id, cat.name, cat.icon, COUNT(c.id) AS n,
      SUM(CASE WHEN c.status IN ('Pending','In Progress') THEN 1 ELSE 0 END) AS open
    FROM categories cat LEFT JOIN complaints c ON c.category_id = cat.id
    GROUP BY cat.id ORDER BY n DESC, cat.name`).all();
  const todayNew = db.prepare("SELECT COUNT(*) AS n FROM complaints WHERE date(created_at) = date('now','localtime')").get().n;
  const students = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'student'").get().n;
  res.render('admin/dashboard', { title: 'Admin Dashboard', stats, urgent, byCategory, todayNew, students });
});

// ---------- All complaints ----------
router.get('/complaints', (req, res) => {
  const db = req.app.locals.db;
  const { f, sql, params } = buildFilters(req.query);
  const complaints = db.prepare(`${LIST_SQL}${sql} ORDER BY c.created_at DESC, c.id DESC`).all(...params);
  const categories = db.prepare('SELECT * FROM categories ORDER BY id').all();
  res.render('admin/complaints', { title: 'All Complaints', complaints, categories, filters: f, stats: statusCounts(db) });
});

router.get('/complaints/:id', (req, res) => {
  const db = req.app.locals.db;
  const complaint = db.prepare(`${LIST_SQL} WHERE c.id = ?`).get(Number(req.params.id));
  if (!complaint) return res.status(404).render('error', { title: 'Not found', code: 404, message: 'Complaint not found.' });
  const timeline = db.prepare(`SELECT u.*, us.name AS by_name, us.role AS by_role FROM complaint_updates u
    JOIN users us ON us.id = u.updated_by WHERE u.complaint_id = ? ORDER BY u.created_at, u.id`).all(complaint.id);
  res.render('admin/view', { title: complaint.ref_no, complaint, timeline, errors: [] });
});

// ---------- Update status ----------
router.post('/complaints/:id/status', (req, res) => {
  const db = req.app.locals.db;
  const id = Number(req.params.id);
  const complaint = db.prepare(`${LIST_SQL} WHERE c.id = ?`).get(id);
  if (!complaint) return res.status(404).render('error', { title: 'Not found', code: 404, message: 'Complaint not found.' });

  const status = String(req.body.status || '');
  const remark = String(req.body.remark || '').trim();
  const errors = [];
  if (!STATUSES.includes(status)) errors.push('Please choose a valid status.');
  if (status === complaint.status && !remark) errors.push('Status is unchanged — change the status or add a remark.');
  if ((status === 'Resolved' || status === 'Rejected') && remark.length < 5) {
    errors.push(`A remark (at least 5 characters) is required when marking a complaint as ${status}.`);
  }
  if (remark.length > 500) errors.push('Remark must be 500 characters or fewer.');

  if (errors.length) {
    const timeline = db.prepare(`SELECT u.*, us.name AS by_name, us.role AS by_role FROM complaint_updates u
      JOIN users us ON us.id = u.updated_by WHERE u.complaint_id = ? ORDER BY u.created_at, u.id`).all(id);
    return res.status(400).render('admin/view', { title: complaint.ref_no, complaint, timeline, errors, form: { status, remark } });
  }

  db.exec('BEGIN');
  try {
    db.prepare(`UPDATE complaints SET status = ?, updated_at = datetime('now','localtime'),
                resolved_at = CASE WHEN ? = 'Resolved' THEN datetime('now','localtime') ELSE NULL END
                WHERE id = ?`).run(status, status, id);
    db.prepare(`INSERT INTO complaint_updates (complaint_id, updated_by, old_status, new_status, remark)
                VALUES (?, ?, ?, ?, ?)`).run(id, req.session.user.id, complaint.status, status, remark || null);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  req.flash('success', status === complaint.status
    ? `Remark added to ${complaint.ref_no}.`
    : `${complaint.ref_no} updated: ${complaint.status} → ${status}.`);
  res.redirect(`/admin/complaints/${id}`);
});

// ---------- Summary report ----------
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

router.get('/summary', (req, res) => {
  const db = req.app.locals.db;
  const from = DATE_RE.test(req.query.from || '') ? req.query.from : '';
  const to = DATE_RE.test(req.query.to || '') ? req.query.to : '';
  const where = [];
  const params = [];
  if (from) { where.push('date(c.created_at) >= ?'); params.push(from); }
  if (to) { where.push('date(c.created_at) <= ?'); params.push(to); }
  const W = where.length ? ` WHERE ${where.join(' AND ')}` : '';
  const AND = where.length ? ` AND ${where.join(' AND ')}` : '';

  const stats = statusCounts(db, W, params);
  const byCategory = db.prepare(`SELECT cat.name, cat.icon,
      COUNT(c.id) AS total,
      SUM(CASE WHEN c.status = 'Pending' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN c.status = 'In Progress' THEN 1 ELSE 0 END) AS progress,
      SUM(CASE WHEN c.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
      SUM(CASE WHEN c.status = 'Rejected' THEN 1 ELSE 0 END) AS rejected
    FROM categories cat LEFT JOIN complaints c ON c.category_id = cat.id${AND}
    GROUP BY cat.id ORDER BY total DESC, cat.name`).all(...params);
  const byPriority = PRIORITIES.map((p) => ({
    name: p,
    n: db.prepare(`SELECT COUNT(*) AS n FROM complaints c WHERE c.priority = ?${AND}`).get(p, ...params).n,
  }));
  const avg = db.prepare(`SELECT AVG((julianday(resolved_at) - julianday(created_at)) * 24) AS h
    FROM complaints c WHERE c.status = 'Resolved' AND resolved_at IS NOT NULL${AND}`).get(...params).h;

  // Daily trend for the last 14 days (or within the chosen range, capped at 31 days)
  const end = to ? new Date(`${to}T00:00:00`) : new Date();
  const start = from ? new Date(`${from}T00:00:00`) : new Date(end.getTime() - 13 * 86400000);
  const days = [];
  const pad = (n) => String(n).padStart(2, '0');
  for (let d = new Date(start); d <= end && days.length < 31; d.setDate(d.getDate() + 1)) {
    days.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
  }
  const trendRows = db.prepare(`SELECT date(created_at) AS d, COUNT(*) AS n FROM complaints
    WHERE date(created_at) BETWEEN ? AND ? GROUP BY d`).all(days[0] || '', days[days.length - 1] || '');
  const trendMap = Object.fromEntries(trendRows.map((r) => [r.d, r.n]));
  const trend = days.map((d) => ({ d, n: trendMap[d] || 0 }));

  res.render('admin/summary', {
    title: 'Complaint Summary', stats, byCategory, byPriority, trend,
    avgHours: avg == null ? null : avg,
    resolutionRate: stats.total ? Math.round((stats.Resolved / stats.total) * 100) : 0,
    range: { from, to },
    generatedAt: new Date(),
  });
});

// ---------- Extra feature: CSV export ----------
router.get('/export.csv', (req, res) => {
  const db = req.app.locals.db;
  const { sql, params } = buildFilters(req.query);
  const rows = db.prepare(`${LIST_SQL}${sql} ORDER BY c.created_at DESC, c.id DESC`).all(...params);
  const cols = [
    ['Reference', 'ref_no'], ['Title', 'title'], ['Category', 'category'], ['Priority', 'priority'],
    ['Status', 'status'], ['Location', 'location'], ['Student', 'student_name'], ['Reg No', 'student_reg'],
    ['Submitted', 'created_at'], ['Last Updated', 'updated_at'], ['Resolved At', 'resolved_at'], ['Description', 'description'],
  ];
  const esc = (v) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // guard against spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [cols.map(([h]) => esc(h)).join(','), ...rows.map((r) => cols.map(([, k]) => esc(r[k])).join(','))].join('\r\n');
  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="complaints-${stamp}.csv"`);
  res.send(`﻿${csv}`);
});

module.exports = router;
