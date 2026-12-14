/* ============================================================
   Signup Page Controller (Vanilla JS)
   ============================================================ */

import { mountTemplate, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { signup } from '../state/auth.js';
import { navigate } from '../router.js';

export async function renderSignupPage(appEl, _params, isStale) {
  await mountTemplate(appEl, '/pages/signup.html');
  if (isStale()) return;

  const form = $('#signup-form', appEl);
  const nameInput = $('#signup-name', appEl);
  const emailInput = $('#signup-email', appEl);
  const passwordInput = $('#signup-password', appEl);
  const confirmInput = $('#signup-confirm-password', appEl);
  const errorBox = $('#signup-error', appEl);
  const errorText = $('#signup-error-text', appEl);
  const submitBtn = $('#signup-submit-btn', appEl);

  let loading = false;

  function showError(msg) {
    errorText.textContent = msg;
    errorBox.classList.remove('hidden');
  }

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (loading) return;

    errorBox.classList.add('hidden');
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;

    if (!name || !email || !password || !confirmPassword) {
      showError('Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      showError('Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      showError('Passwords do not match');
      return;
    }

    loading = true;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="spinner spinner-sm" style="border-color: #fff; border-top-color: transparent;"></div>';

    try {
      await signup(name, email, password);
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      showError(err.message || 'Registration failed. Email might already be in use.');
    } finally {
      loading = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<span>Create Account</span>${iconSvg('arrow-right', 'icon-md')}`;
    }
  });
}
