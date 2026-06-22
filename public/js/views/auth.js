const AuthView = {
  renderLogin(container) {
    container.innerHTML = `
      <div class="sf-auth-wrap">
        <div class="sf-auth-card">
          <h2>Welcome back</h2>
          <p class="sub">Sign in to manage your shipments and consignees.</p>
          <form id="loginForm">
            <div class="mb-3">
              <label class="form-label">Email</label>
              <input type="email" class="form-control" id="loginEmail" required autocomplete="email" placeholder="you@business.pk">
            </div>
            <div class="mb-3">
              <label class="form-label">Password</label>
              <input type="password" class="form-control" id="loginPassword" required autocomplete="current-password">
            </div>
            <button class="btn btn-red w-100" type="submit" id="loginBtn">
              <i class="fa-solid fa-right-to-bracket"></i> Sign in
            </button>
          </form>
          <div class="sf-auth-switch">
            New merchant? <a href="#/register">Create an account</a>
          </div>
        </div>
      </div>
    `;
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('loginBtn');
      btn.disabled = true; btn.innerHTML = '<span class="sf-spinner"></span> Signing in…';
      try {
        const r = await API.post('auth/login', {
          email: document.getElementById('loginEmail').value.trim(),
          password: document.getElementById('loginPassword').value,
        });
        App.setUser(r.user);
        UI.toast('Welcome back, ' + (r.user.business_name || r.user.name), 'ok');
        if (r.user.role === 'admin') location.hash = '#/admin';
        else location.hash = '#/dashboard';
      } catch (err) {
        UI.toast(err.message || 'Login failed', 'err');
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Sign in';
      }
    });
  },

  renderRegister(container) {
    container.innerHTML = `
      <div class="sf-auth-wrap">
        <div class="sf-auth-card">
          <h2>Create merchant account</h2>
          <p class="sub">For sellers, wholesalers, and B2B merchants who need to dispatch inventory across Pakistan.</p>
          <form id="regForm">
            <div class="mb-3">
              <label class="form-label">Business name <span class="text-danger">*</span></label>
              <input type="text" class="form-control" id="regBusiness" required placeholder="e.g. Tariq Textiles">
            </div>
            <div class="mb-3">
              <label class="form-label">Your name (contact person) <span class="text-danger">*</span></label>
              <input type="text" class="form-control" id="regName" required placeholder="e.g. Hamza Tariq">
            </div>
            <div class="mb-3">
              <label class="form-label">Email</label>
              <input type="email" class="form-control" id="regEmail" required placeholder="you@business.pk">
            </div>
            <div class="mb-3">
              <label class="form-label">Phone (optional)</label>
              <input type="tel" class="form-control" id="regPhone" placeholder="+92-3XX-XXXXXXX">
            </div>
            <div class="mb-3">
              <label class="form-label">Password</label>
              <input type="password" class="form-control" id="regPassword" required minlength="6">
              <small class="form-text">Minimum 6 characters.</small>
            </div>
            <button class="btn btn-red w-100" type="submit" id="regBtn">
              <i class="fa-solid fa-store"></i> Create merchant account
            </button>
          </form>
          <div class="sf-auth-switch">
            Already have an account? <a href="#/login">Sign in</a>
          </div>
        </div>
      </div>
    `;
    document.getElementById('regForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('regBtn');
      btn.disabled = true; btn.innerHTML = '<span class="sf-spinner"></span> Creating…';
      try {
        const r = await API.post('auth/register', {
          businessName: document.getElementById('regBusiness').value.trim(),
          name: document.getElementById('regName').value.trim(),
          email: document.getElementById('regEmail').value.trim(),
          phone: document.getElementById('regPhone').value.trim(),
          password: document.getElementById('regPassword').value,
        });
        App.setUser(r.user);
        UI.toast('Welcome aboard, ' + (r.user.business_name || r.user.name), 'ok');
        location.hash = '#/dashboard';
      } catch (err) {
        UI.toast(err.message || 'Registration failed', 'err');
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-store"></i> Create merchant account';
      }
    });
  },
};
