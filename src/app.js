// Express application factory. Kept separate from server.js so tests can
// create an app against a temporary database.
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const { icon } = require('./icons');

const { STATUSES, PRIORITIES, STATUS_META, DEPARTMENTS } = require('./constants');

function fmtDate(s, withTime = true) {
  if (!s) return '—';
  const d = new Date(String(s).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return s;
  const opts = { day: '2-digit', month: 'short', year: 'numeric' };
  if (withTime) Object.assign(opts, { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleString('en-GB', opts);
}

function timeAgo(s) {
  const d = new Date(String(s).replace(' ', 'T'));
  const sec = Math.round((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return 'just now';
  const units = [[86400 * 30, 'month'], [86400, 'day'], [3600, 'hour'], [60, 'minute']];
  for (const [u, name] of units) {
    if (sec >= u) {
      const n = Math.floor(sec / u);
      return `${n} ${name}${n > 1 ? 's' : ''} ago`;
    }
  }
  return 'just now';
}

function createApp(db) {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));
  app.locals.db = db;
  Object.assign(app.locals, { icon, fmtDate, timeAgo, STATUSES, PRIORITIES, STATUS_META, DEPARTMENTS, appName: 'CampusFix' });

  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use(express.urlencoded({ extended: false }));
  app.use(session({
    name: 'campusfix.sid',
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 },
  }));

  // flash messages + current user available to every view
  app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.flash = req.session.flash || null;
    res.locals.path = req.path;
    delete req.session.flash;
    req.flash = (type, message) => { req.session.flash = { type, message }; };
    next();
  });

  app.get('/', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    res.redirect(req.session.user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
  });

  app.use(require('./routes/auth'));
  app.use('/student', require('./routes/student'));
  app.use('/admin', require('./routes/admin'));

  app.use((req, res) => res.status(404).render('error', {
    title: 'Page not found', code: 404, message: 'The page you are looking for does not exist.',
  }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).render('error', { title: 'Server error', code: 500, message: 'Something went wrong. Please try again.' });
  });

  return app;
}

module.exports = { createApp };
