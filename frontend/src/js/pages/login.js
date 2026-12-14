/* ============================================================
   Login Page Controller (Vanilla JS)
   ============================================================ */

import { mountTemplate, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { login } from '../state/auth.js';
import { navigate, getRedirectAfterLogin } from '../router.js';

export async function renderLoginPage(appEl, _params, isStale) {
  await mountTemplate(appEl, '/pages/login.html');
  if (isStale()) return;

  const form = $('#login-form', appEl);
  const emailInput = $('#login-email', appEl);
  const passwordInput = $('#login-password', appEl);
  const errorBox = $('#login-error', appEl);
  const errorText = $('#login-error-text', appEl);
  const submitBtn = $('#login-submit-btn', appEl);

  let loading = false;

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (loading) return;

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    errorBox.classList.add('hidden');

    if (!email || !password) {
      errorText.textContent = 'Please fill in all fields';
      errorBox.classList.remove('hidden');
      return;
    }

    loading = true;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="spinner spinner-sm" style="border-color: #fff; border-top-color: transparent;"></div>';

    try {
      await login(email, password);
      navigate(getRedirectAfterLogin(), { replace: true });
    } catch (err) {
      console.error(err);
      errorText.textContent = err.message || 'Invalid email or password';
      errorBox.classList.remove('hidden');
    } finally {
      loading = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>Sign In</span>${iconSvg('arrow-right', 'icon-md')}`;
    }
  });
}
