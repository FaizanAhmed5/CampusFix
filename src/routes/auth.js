// MODULE 1 — User Authentication & Access Management
const express = require('express');
const { hashPassword, verifyPassword } = require('../db');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('login', { title: 'Sign in', errors: [], form: {} });
});

router.post('/login', (req, res, next) => {
  const db = req.app.locals.db;
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const errors = [];
  if (!email || !password) errors.push('Email and password are required.');

  const user = errors.length ? null : db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!errors.length && (!user || !verifyPassword(password, user.password_hash))) {
    errors.push('Invalid email or password.');
  }
  if (errors.length) return res.status(401).render('login', { title: 'Sign in', errors, form: { email } });

  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role, reg_no: user.reg_no };
    req.session.flash = { type: 'success', message: `Welcome back, ${user.name.split(' ')[0]}!` };
    res.redirect(user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
  });
});

router.get('/register', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.render('register', { title: 'Create account', errors: [], form: {} });
});

router.post('/register', (req, res) => {
  const db = req.app.locals.db;
  const form = {
    name: String(req.body.name || '').trim(),
    email: String(req.body.email || '').trim().toLowerCase(),
    reg_no: String(req.body.reg_no || '').trim().toUpperCase(),
    department: String(req.body.department || '').trim(),
  };
  const password = String(req.body.password || '');
  const confirm = String(req.body.confirm || '');
  const errors = [];

  if (form.name.length < 3) errors.push('Full name must be at least 3 characters.');
  if (!EMAIL_RE.test(form.email)) errors.push('Please enter a valid email address.');
  if (!form.reg_no) errors.push('Registration number is required.');
  if (!form.department) errors.push('Please select your department.');
  if (password.length < 6) errors.push('Password must be at least 6 characters.');
  if (password !== confirm) errors.push('Passwords do not match.');
  if (!errors.length && db.prepare('SELECT id FROM users WHERE email = ?').get(form.email)) {
    errors.push('An account with this email already exists.');
  }
  if (errors.length) return res.status(400).render('register', { title: 'Create account', errors, form });

  db.prepare(`INSERT INTO users (name, email, reg_no, department, password_hash, role)
              VALUES (?, ?, ?, ?, ?, 'student')`)
    .run(form.name, form.email, form.reg_no, form.department, hashPassword(password));

  req.flash('success', 'Account created successfully. Please sign in.');
  res.redirect('/login');
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('campusfix.sid');
    res.redirect('/login');
  });
});

module.exports = router;
