// Main app: hash-based router + auth state.
const App = (() => {
  let user = null;
  const appEl = () => document.getElementById('app');

  async function init() {
    // Restore session
    try {
      const r = await API.get('auth/me');
      user = r.user;
    } catch (e) {
      user = null;
    }
    renderNav();
    bindNav();
    route();
    window.addEventListener('hashchange', route);
  }

  function setUser(u) {
    user = u;
    renderNav();
  }

  function renderNav() {
    const auth = document.getElementById('navAuth');
    if (user) {
      const dashboardLink = user.role === 'admin'
        ? '<a href="#/admin" data-link><i class="fa-solid fa-user-shield"></i> Admin</a>'
        : '<a href="#/dashboard" data-link><i class="fa-solid fa-gauge"></i> Dashboard</a>';
      auth.innerHTML = `
        <span class="sf-nav-auth-group">
          ${dashboardLink}
          <button class="btn btn-ghost btn-sm" id="logoutBtn"><i class="fa-solid fa-right-from-bracket"></i> ${UI.escapeHtml(user.name.split(' ')[0])}</button>
        </span>
      `;
      const btn = document.getElementById('logoutBtn');
      btn.addEventListener('click', async () => {
        await API.post('auth/logout');
        user = null;
        UI.toast('Signed out', 'ok');
        location.hash = '#/';
        renderNav();
      });
    } else {
      auth.innerHTML = `
        <span class="sf-nav-auth-group">
          <a href="#/login" data-link>Sign in</a>
          <a href="#/register" class="btn btn-red btn-sm">Sign up</a>
        </span>
      `;
    }
    highlightNav();
  }

  function bindNav() {
    const toggle = document.getElementById('navToggle');
    const links = document.getElementById('navLinks');
    toggle.addEventListener('click', () => links.classList.toggle('open'));
    document.addEventListener('click', (e) => {
      if (e.target.closest('#navLinks a')) {
        links.classList.remove('open');
      }
    });
  }

  function highlightNav() {
    const hash = location.hash || '#/';
    document.querySelectorAll('#navLinks a[data-link]').forEach((a) => {
      const href = a.getAttribute('href');
      a.classList.toggle('active', hash === href || (href !== '#/' && hash.startsWith(href)));
    });
  }

  function route() {
    highlightNav();
    const hash = location.hash || '#/';
    const path = hash.slice(1); // remove #
    const parts = path.split('/').filter(Boolean);
    const root = parts[0] || '';
    const c = appEl();
    window.scrollTo(0, 0);

    if (root === '' || root === 'home') return LandingView.render(c);
    if (root === 'login') return AuthView.renderLogin(c);
    if (root === 'register') return AuthView.renderRegister(c);
    if (root === 'quote') return QuoteView.render(c);
    if (root === 'track') {
      return TrackView.render(c, { tracking: parts[1] || '' });
    }
    if (root === 'dashboard') {
      if (!user) { location.hash = '#/login'; return; }
      return DashboardView.render(c);
    }
    if (root === 'new-shipment') {
      if (!user) { location.hash = '#/login'; return; }
      return NewShipmentView.render(c);
    }
    if (root === 'shipment') {
      if (!user) { location.hash = '#/login'; return; }
      return ShipmentDetailView.render(c, { id: parts[1] });
    }
    if (root === 'admin') {
      if (!user) { location.hash = '#/login'; return; }
      if (user.role !== 'admin') {
        UI.toast('Admin only', 'err');
        location.hash = '#/dashboard';
        return;
      }
      return AdminView.render(c);
    }
    UI.empty(c, { icon: 'fa-circle-question', title: 'Page not found', message: 'Try the home page.' });
  }

  return { init, setUser, get user() { return user; } };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
