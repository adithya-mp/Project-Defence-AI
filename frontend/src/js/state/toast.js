/* ============================================================
   Global Toast Notification Manager (Vanilla JS)
   ============================================================ */

import { iconSvg } from '../utils/icons.js';
import { escapeHtml } from '../utils/dom.js';

export function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const isError = type === 'error';
  const isSuccess = type === 'success';
  const variantClass = isError ? 'toast-error' : isSuccess ? 'toast-success' : '';
  const iconName = isError ? 'alert-triangle' : isSuccess ? 'check-circle-2' : 'info';
  const iconColor = isError ? 'text-rose-400' : isSuccess ? 'text-emerald-400' : 'text-indigo-400';

  const toast = document.createElement('div');
  toast.className = `toast-item ${variantClass}`;
  toast.innerHTML = `
    <div class="flex items-center gap-2.5">
      <span class="${iconColor}">${iconSvg(iconName, 'icon-md')}</span>
      <span style="font-size: 0.75rem; font-weight: 500; line-height: 1.4;">${escapeHtml(message)}</span>
    </div>
    <button type="button" class="toast-close" aria-label="Close notification">
      ${iconSvg('x', 'icon-sm')}
    </button>
  `;

  const remove = () => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  };

  toast.querySelector('.toast-close')?.addEventListener('click', remove);
  container.appendChild(toast);

  setTimeout(remove, duration);
}
