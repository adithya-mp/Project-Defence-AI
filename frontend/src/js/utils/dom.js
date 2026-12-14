/* ============================================================
   DOM & HTML Template Helpers
   ============================================================ */

import { hydrateIcons } from './icons.js';

const templateCache = new Map();

export function $(selector, root = document) {
  return root.querySelector(selector);
}

export function $$(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function loadTemplate(url) {
  if (templateCache.has(url)) {
    return templateCache.get(url);
  }
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load HTML template: ${url}`);
  }
  const html = await response.text();
  templateCache.set(url, html);
  return html;
}

export async function mountTemplate(targetSelector, url) {
  const target = typeof targetSelector === 'string' ? $(targetSelector) : targetSelector;
  if (!target) return null;
  const html = await loadTemplate(url);
  target.innerHTML = html;
  hydrateIcons(target);
  return target;
}
