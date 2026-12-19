// Role-based access control (2 roles: student, admin).
function requireLogin(req, res, next) {
  if (!req.session.user) {
    req.flash('error', 'Please sign in to continue.');
    return res.redirect('/login');
  }
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.session.user) {
      req.flash('error', 'Please sign in to continue.');
      return res.redirect('/login');
    }
    if (req.session.user.role !== role) {
      return res.status(403).render('error', {
        title: 'Access denied', code: 403,
        message: 'You do not have permission to open this page.',
      });
    }
    next();
  };
}

module.exports = { requireLogin, requireRole };
