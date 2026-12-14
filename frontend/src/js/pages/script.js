/* ============================================================
   Presentation Script Page Controller (Vanilla JS)
   ============================================================ */

import ApiService from '../services/api.js';
import { showToast } from '../state/toast.js';
import { mountTemplate, escapeHtml, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { renderNavbar } from '../components/navbar.js';
import { renderSidebar } from '../components/sidebar.js';

const SCRIPT_TYPES = [
  '1-minute project introduction',
  '3-minute project explanation',
  '5-minute full presentation',
  '10-minute detailed presentation',
  'Slide-wise explanation',
  'Code walkthrough script',
  'Conclusion and future scope script'
];

export async function renderScriptPage(appEl, params, isStale) {
  const { id } = params;
  await mountTemplate(appEl, '/pages/script.html');
  if (isStale()) return;

  await Promise.all([
    renderNavbar('#navbar-slot'),
    renderSidebar('#sidebar-slot', id)
  ]);
  if (isStale()) return;

  localStorage.setItem('activeProjectId', id);
  const rootEl = $('#script-root', appEl);

  let project = null;
  let importantFiles = [];
  let scripts = [];
  let loading = true;
  let generating = false;
  let error = '';
  let showConfirmModal = false;
  let selectedType = SCRIPT_TYPES[0];
  let copied = false;

  function downloadTxt(script) {
    if (!script) return;
    const element = document.createElement('a');
    const file = new Blob([script.script_content], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = `${script.script_type.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    showToast('Script TXT download started!', 'success');
  }

  function render() {
    if (!rootEl || isStale()) return;

    if (loading) {
      rootEl.innerHTML = `
        <div class="space-y-8 animate-pulse">
          <div class="page-header page-header-bordered">
            <div class="space-y-3">
              <div class="skeleton-line" style="height: 1rem; width: 7rem;"></div>
              <div class="skeleton-block" style="height: 2rem; width: 16rem;"></div>
            </div>
          </div>
          <div class="glass-panel" style="height: 4rem; border-radius: 1rem;"></div>
          <div class="glass-panel" style="height: 14rem; border-radius: 1rem;"></div>
        </div>
      `;
      return;
    }

    const activeScript = scripts.find(s => s.script_type === selectedType) || null;
    const hasAnalysis = project && project.analysis;
    const hasWalkthrough = importantFiles && importantFiles.length > 0;

    rootEl.innerHTML = `
      ${project ? `
        <div class="page-header page-header-bordered">
          <div>
            <div class="pill-badge" style="margin-bottom: 0.5rem;">
              ${iconSvg('file-text', 'icon-sm')}
              <span>Presentation Prep</span>
            </div>
            <h1 class="page-title">Presentation Script Generator</h1>
            <p class="text-slate-400 flex items-center gap-1.5" style="font-size: 0.75rem; margin-top: 0.375rem;">
              <span>Project:</span>
              <a href="/project/${escapeHtml(project.id)}/report" data-link class="text-indigo-400">${escapeHtml(project.project_name)}</a>
            </p>
          </div>
        </div>
      ` : ''}

      ${error ? `
        <div class="alert-error">
          ${iconSvg('alert-triangle', 'icon-lg text-red-400')}
          <span>${escapeHtml(error)}</span>
        </div>
      ` : ''}

      ${project && (!hasAnalysis || !hasWalkthrough) ? `
        <div class="glass-panel text-center space-y-6" style="padding: 4rem 2rem; border-radius: 1.5rem;">
          <div class="icon-box icon-box-indigo" style="margin: 0 auto; width: 4rem; height: 4rem; border: 1px solid rgba(99,102,241,0.2);">
            ${iconSvg('alert-triangle', 'icon-2xl')}
          </div>
          <h2 class="text-white" style="font-size: 1.25rem; font-weight: 700;">Analysis &amp; Walkthrough Needed First</h2>
          <p class="text-slate-400" style="font-size: 0.75rem; max-width: 28rem; margin: 0 auto; line-height: 1.6;">
            To generate high-quality, project-specific speech scripts, the system needs to analyze your repository contents and code structures first.
          </p>
          <div class="flex flex-wrap items-center justify-center gap-4" style="padding-top: 1rem;">
            ${!hasAnalysis ? `
              <a href="/project/${escapeHtml(project.id)}/report" data-link class="btn btn-primary btn-sm">
                ${iconSvg('sparkles', 'icon-sm')}
                <span>Run Project Analysis</span>
              </a>
            ` : ''}
            ${!hasWalkthrough ? `
              <a href="/project/${escapeHtml(project.id)}/explanation" data-link class="btn btn-secondary btn-sm">
                ${iconSvg('book-open', 'icon-sm text-indigo-400')}
                <span>Generate Code Walkthrough</span>
              </a>
            ` : ''}
          </div>
        </div>
      ` : project ? `
        <div class="space-y-6">
          <div class="glass-panel" style="padding: 1.5rem; border-radius: 1rem;">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div>
                <label for="script-type-select" class="text-white" style="font-size: 0.75rem; font-weight: 700; display: block;">Choose Speech / Presentation Script Type</label>
                <p class="text-slate-500" style="font-size: 10px; margin-top: 0.25rem;">Select the length or section of script you want to prepare</p>
              </div>
              <div class="flex flex-wrap items-center gap-3">
                <select id="script-type-select" class="form-select" style="width: 18rem; font-size: 0.75rem;" ${generating ? 'disabled' : ''}>
                  ${SCRIPT_TYPES.map(t => `<option value="${escapeHtml(t)}" ${t === selectedType ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                </select>
                <button type="button" id="script-generate-btn" class="btn btn-primary btn-sm" ${generating ? 'disabled' : ''}>
                  ${generating ? `<div class="spinner spinner-sm" style="border-color:#fff; border-top-color:transparent;"></div><span>Generating...</span>`
                    : activeScript ? `${iconSvg('refresh-cw', 'icon-sm')}<span>Regenerate Script</span>`
                    : `${iconSvg('play', 'icon-sm')}<span>Generate Script</span>`}
                </button>
              </div>
            </div>
          </div>

          ${generating ? `
            <div class="glass-panel text-center space-y-4 animate-pulse" style="padding: 5rem 2rem; border-radius: 1rem; border-color: rgba(99,102,241,0.2);">
              <div class="spinner spinner-lg" style="margin: 0 auto;"></div>
              <h3 class="text-white" style="font-size: 1rem; font-weight: 700;">Formulating Presentation Script</h3>
              <p class="text-slate-400" style="font-size: 0.75rem; max-width: 24rem; margin: 0 auto; line-height: 1.6;">
                Structuring spoken speech notes matching your technology stack, folders architecture, and codebase details. Activating pacing guides...
              </p>
            </div>
          ` : activeScript ? `
            <div class="glass-panel space-y-6" style="padding: 1.5rem; border-radius: 1rem;">
              <div class="flex flex-wrap items-center justify-between gap-3" style="border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 1rem;">
                <div class="flex items-center gap-2">
                  ${iconSvg('clock', 'icon-md text-indigo-400')}
                  <span class="tag" style="background: rgba(99,102,241,0.2); color: #a5b4fc; font-size: 0.75rem;">Est. Pacing: ${escapeHtml(activeScript.duration)}</span>
                </div>
                <div class="flex flex-wrap items-center gap-2 action-buttons-row">
                  <button type="button" id="script-copy-btn" class="btn btn-ghost btn-sm">
                    ${copied ? `${iconSvg('check', 'icon-sm text-emerald-400')}<span class="text-emerald-400">Copied</span>` : `${iconSvg('copy', 'icon-sm')}<span>Copy Text</span>`}
                  </button>
                  <button type="button" id="script-print-btn" class="btn btn-indigo-soft btn-sm">
                    ${iconSvg('download', 'icon-sm')}
                    <span>Export PDF</span>
                  </button>
                  <button type="button" id="script-download-btn" class="btn btn-ghost btn-sm">
                    ${iconSvg('download', 'icon-sm')}
                    <span>Download TXT</span>
                  </button>
                </div>
              </div>

              <div class="code-preview-box" style="border-radius: 0.75rem; border: 1px solid rgba(255,255,255,0.05); font-family: inherit; font-size: 0.875rem; max-height: 550px;">${escapeHtml(activeScript.script_content)}</div>

              <div class="surface-card flex items-start gap-3" style="padding: 1rem;">
                <span class="text-indigo-400">${iconSvg('sparkles', 'icon-lg')}</span>
                <div>
                  <h4 class="text-white" style="font-size: 0.75rem; font-weight: 700;">Presentation Coaching Advice</h4>
                  <p class="text-slate-400" style="font-size: 11px; margin-top: 0.25rem; line-height: 1.5;">
                    This script is drafted using conversational English to make it simple to memorize and speak. Practice reciting it aloud, maintain eye contact with examiners, and slide-transition at natural check-points.
                  </p>
                </div>
              </div>
            </div>
          ` : `
            <div class="glass-panel text-center space-y-4" style="padding: 3rem; border-radius: 1.5rem;">
              <div class="icon-box icon-box-indigo" style="margin: 0 auto; border: 1px solid rgba(99,102,241,0.2);">
                ${iconSvg('file-text', 'icon-xl')}
              </div>
              <h3 class="text-white" style="font-size: 1rem; font-weight: 700;">Ready to Generate Script</h3>
              <p class="text-slate-500" style="font-size: 0.75rem; max-width: 24rem; margin: 0 auto;">
                No script has been generated yet for "${escapeHtml(selectedType)}". Click the "Generate Script" button above to formulate it with AI.
              </p>
            </div>
          `}
        </div>
      ` : ''}

      ${showConfirmModal ? `
        <div class="modal-backdrop">
          <div class="modal-box text-center space-y-6">
            <div class="icon-box" style="margin: 0 auto; background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.2); color: #fbbf24;">
              ${iconSvg('alert-triangle', 'icon-xl')}
            </div>
            <div class="space-y-2">
              <h3 class="text-white" style="font-size: 1.125rem; font-weight: 700;">Regenerate Script?</h3>
              <p class="text-slate-400" style="font-size: 0.75rem; line-height: 1.6;">
                Are you sure you want to regenerate this presentation script? This will overwrite your existing script.
              </p>
            </div>
            <div class="flex items-center gap-3">
              <button type="button" id="script-modal-cancel" class="btn btn-secondary btn-sm flex-1">Cancel</button>
              <button type="button" id="script-modal-confirm" class="btn btn-primary btn-sm flex-1">Confirm</button>
            </div>
          </div>
        </div>
      ` : ''}
    `;

    $('#script-type-select', rootEl)?.addEventListener('change', (e) => {
      selectedType = e.target.value;
      copied = false;
      render();
    });

    $('#script-generate-btn', rootEl)?.addEventListener('click', () => {
      if (activeScript) {
        showConfirmModal = true;
        render();
      } else {
        handleGenerateScript();
      }
    });

    $('#script-copy-btn', rootEl)?.addEventListener('click', () => {
      if (!activeScript) return;
      navigator.clipboard.writeText(activeScript.script_content);
      copied = true;
      showToast('Copied script to clipboard!', 'success');
      render();
      setTimeout(() => {
        if (!isStale()) {
          copied = false;
          render();
        }
      }, 2000);
    });

    $('#script-print-btn', rootEl)?.addEventListener('click', () => window.print());
    $('#script-download-btn', rootEl)?.addEventListener('click', () => downloadTxt(activeScript));
    $('#script-modal-cancel', rootEl)?.addEventListener('click', () => {
      showConfirmModal = false;
      render();
    });
    $('#script-modal-confirm', rootEl)?.addEventListener('click', () => {
      showConfirmModal = false;
      handleGenerateScript();
    });
  }

  async function handleGenerateScript() {
    try {
      generating = true;
      error = '';
      render();

      const result = await ApiService.post(`/presentation/${id}/generate`, {
        script_type: selectedType
      });
      if (isStale()) return;

      const idx = scripts.findIndex(s => s.script_type === selectedType);
      if (idx !== -1) {
        scripts = scripts.map((s, i) => i === idx ? result : s);
      } else {
        scripts = [...scripts, result];
      }
      showToast('AI script generated successfully!', 'success');
    } catch (err) {
      console.error(err);
      error = err.message || 'Failed to generate presentation script.';
      showToast('Failed to generate script.', 'error');
    } finally {
      generating = false;
      render();
    }
  }

  render();

  try {
    const [projData, filesData, scriptsData] = await Promise.all([
      ApiService.get(`/repo/projects/${id}`),
      ApiService.get(`/repo/projects/${id}/important-files`),
      ApiService.get(`/presentation/${id}/scripts`)
    ]);
    if (isStale()) return;
    project = projData;
    importantFiles = filesData;
    scripts = scriptsData;
  } catch (err) {
    console.error(err);
    error = err.message || 'Failed to load presentation scripts data.';
  } finally {
    loading = false;
    render();
  }
}
