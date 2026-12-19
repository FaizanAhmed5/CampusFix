// CampusFix — small UI enhancements (no frameworks, no external calls)
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Theme toggle (light / dark), remembered in localStorage
  const themeBtn = $('#themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('cf-theme', next);
    });
  }

  // Mobile sidebar
  const sidebar = $('#sidebar');
  const backdrop = $('#backdrop');
  const menuBtn = $('#menuBtn');
  const closeMenu = () => { sidebar && sidebar.classList.remove('open'); backdrop && backdrop.classList.remove('show'); };
  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', () => { sidebar.classList.add('open'); backdrop.classList.add('show'); });
    backdrop.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  }

  // Demo account quick-fill on the login page
  $$('[data-fill]').forEach((btn) => btn.addEventListener('click', () => {
    const [email, pw] = btn.dataset.fill.split('|');
    const form = $('form[action="/login"]');
    form.email.value = email;
    form.password.value = pw;
    form.querySelector('button[type="submit"]').focus();
  }));

  // Show / hide password
  $$('[data-pw-toggle]').forEach((btn) => btn.addEventListener('click', () => {
    const input = btn.parentElement.querySelector('input');
    input.type = input.type === 'password' ? 'text' : 'password';
  }));

  // Character counters
  $$('[data-count]').forEach((el) => {
    const counter = el.closest('.field').querySelector('[data-counter]');
    if (!counter) return;
    const update = () => { counter.textContent = el.value.length; };
    el.addEventListener('input', update);
    update();
  });

  // Auto-hide success messages
  $$('.alert-success[data-autohide]').forEach((el) => {
    setTimeout(() => {
      el.style.transition = 'opacity .4s, transform .4s';
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      setTimeout(() => el.remove(), 400);
    }, 5000);
  });

  // Animate chart bars from zero
  const bars = $$('.hbar-fill, .col-bar');
  bars.forEach((b) => {
    const prop = b.classList.contains('col-bar') ? 'height' : 'width';
    const target = b.style[prop];
    b.style[prop] = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => { b.style[prop] = target; }));
  });

  // Prevent double submits
  $$('form').forEach((f) => f.addEventListener('submit', () => {
    const btn = f.querySelector('button[type="submit"], button:not([type])');
    if (btn && f.method.toLowerCase() === 'post') setTimeout(() => { btn.disabled = true; }, 0);
  }));
})();
