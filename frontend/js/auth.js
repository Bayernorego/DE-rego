/**
 * DE-REGO — AUTH PAGE JS
 */

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initForms();
  initPasswordStrength();
  initTogglePassword();

  // Redirect if already logged in
  if (API.isLoggedIn()) {
    const user = API.getUser();
    if (user?.is_admin) window.location.href = 'dashboard.html';
    else window.location.href = 'menu.html';
  }
});

function initTabs() {
  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');
  const switchToRegister = document.getElementById('switchToRegister');
  const switchToLogin = document.getElementById('switchToLogin');

  function showLogin() {
    document.getElementById('loginForm').style.display = 'flex';
    document.getElementById('registerForm').style.display = 'none';
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
  }

  function showRegister() {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'flex';
    loginTab.classList.remove('active');
    registerTab.classList.add('active');
  }

  loginTab?.addEventListener('click', showLogin);
  registerTab?.addEventListener('click', showRegister);
  switchToRegister?.addEventListener('click', (e) => { e.preventDefault(); showRegister(); });
  switchToLogin?.addEventListener('click', (e) => { e.preventDefault(); showLogin(); });
}

function initForms() {
  // Login
  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    btn.textContent = 'Signing in...';
    btn.disabled = true;
    hideError();

    try {
      const data = await API.login(email, password);

      // Show success
      document.getElementById('loginForm').style.display = 'none';
      const success = document.getElementById('authSuccess');
      success.style.display = 'block';
      document.getElementById('authSuccessMsg').textContent =
        `Welcome back, ${data.user?.first_name || 'friend'}! Redirecting...`;

      setTimeout(() => {
        if (data.user?.is_admin) window.location.href = 'dashboard.html';
        else window.location.href = 'menu.html';
      }, 1500);
    } catch (err) {
      showError(err.message || 'Invalid email or password. Please try again.');
      btn.textContent = 'Sign In';
      btn.disabled = false;
    }
  });

  // Register
  document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');

    const firstName = document.getElementById('regFirstName').value.trim();
    const lastName = document.getElementById('regLastName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regPasswordConfirm').value;
    const terms = document.getElementById('termsAccept').checked;

    if (!terms) { showError('Please accept the Terms of Service to continue.'); return; }
    if (password !== confirm) { showError('Passwords do not match. Please try again.'); return; }
    if (password.length < 8) { showError('Password must be at least 8 characters long.'); return; }

    btn.textContent = 'Creating account...';
    btn.disabled = true;
    hideError();

    try {
      await API.register({ first_name: firstName, last_name: lastName, email, phone, password });

      document.getElementById('registerForm').style.display = 'none';
      const success = document.getElementById('authSuccess');
      success.style.display = 'block';
      document.getElementById('authSuccessMsg').textContent =
        `Welcome to DE-Rego, ${firstName}! Your account has been created. You get 10% off your first order 🎉`;

      // Auto login
      try {
        await API.login(email, password);
      } catch {}
    } catch (err) {
      showError(err.message || 'Registration failed. This email may already be registered.');
      btn.textContent = 'Create Account';
      btn.disabled = false;
    }
  });
}

function showError(msg) {
  const el = document.getElementById('authError');
  if (el) { el.textContent = msg; el.style.display = 'block'; }
}

function hideError() {
  const el = document.getElementById('authError');
  if (el) el.style.display = 'none';
}

function initPasswordStrength() {
  document.getElementById('regPassword')?.addEventListener('input', (e) => {
    const pwd = e.target.value;
    const strength = document.getElementById('passwordStrength');
    if (!strength) return;

    let level = 'weak';
    if (pwd.length >= 8 && /[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) level = 'strong';
    else if (pwd.length >= 6) level = 'medium';

    strength.className = `password-strength ${level}`;
  });
}

function initTogglePassword() {
  document.querySelectorAll('.toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      input.type = input.type === 'password' ? 'text' : 'password';
      btn.textContent = input.type === 'password' ? '👁️' : '🙈';
    });
  });
}
