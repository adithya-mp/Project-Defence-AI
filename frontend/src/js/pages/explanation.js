/* ============================================================
   Code Explanation Walkthrough Page Controller (Vanilla JS)
   ============================================================ */

import ApiService from '../services/api.js';
import { showToast } from '../state/toast.js';
import { mountTemplate, escapeHtml, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { renderNavbar } from '../components/navbar.js';
import { renderSidebar } from '../components/sidebar.js';

function getCategoryStyle(filePath) {
  const ext = (filePath.split('.').pop() || '').toLowerCase();
  if (ext === 'py') return 'color: #38bdf8; border-color: rgba(56,189,248,0.2); background: rgba(56,189,248,0.1);';
  if (ext === 'js' || ext === 'jsx') return 'color: #fbbf24; border-color: rgba(251,191,36,0.2); background: rgba(251,191,36,0.1);';
  if (ext === 'ts' || ext === 'tsx') return 'color: #818cf8; border-color: rgba(129,140,248,0.2); background: rgba(129,140,248,0.1);';
  if (ext === 'json') return 'color: #2dd4bf; border-color: rgba(45,212,191,0.2); background: rgba(45,212,191,0.1);';
  if (ext === 'db' || ext === 'sqlite') return 'color: #34d399; border-color: rgba(52,211,153,0.2); background: rgba(52,211,153,0.1);';
  return 'color: #94a3b8; border-color: rgba(148,163,184,0.2); background: rgba(148,163,184,0.1);';
}

export async function renderExplanationPage(appEl, params, isStale) {
  const { id } = params;
  await mountTemplate(appEl, '/pages/explanation.html');
  if (isStale()) return;

  await Promise.all([
    renderNavbar('#navbar-slot'),
    renderSidebar('#sidebar-slot', id)
  ]);
  if (isStale()) return;

  localStorage.setItem('activeProjectId', id);
  const rootEl = $('#explanation-root', appEl);

  let project = null;
  let explanations = [];
  let loading = true;
  let error = '';
  let generating = false;
  let generatingFile = '';
  let copiedKey = '';
  let expandedFile = '';
  let showConfirmModal = false;

  function handleDownloadTxt() {
    if (explanations.length === 0) return;
    let textContent = `CODE WALKTHROUGH REPORT - ${project?.project_name || 'Project'}\n`;
    textContent += `==================================================\n\n`;
    explanations.forEach((file, idx) => {
      textContent += `${idx + 1}. FILE: ${file.file_path}\n`;
      textContent += `--------------------------------------------------\n`;
      textContent += `Purpose:\n${file.file_purpose || 'N/A'}\n\n`;
      textContent += `Explanation:\n${file.explanation || 'N/A'}\n\n`;
      textContent += `Presentation Script:\n"${file.presentation_script || 'N/A'}"\n\n`;
      textContent += `Viva Questions:\n${file.viva_questions || 'N/A'}\n\n`;
      textContent += `==================================================\n\n`;
    });

    const element = document.createElement('a');
    const file = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = `${(project?.project_name || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_walkthrough.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    showToast('Walkthrough TXT download started!', 'success');
  }

  function render() {
    if (!rootEl || isStale()) return;
    const savedScroll = window.scrollY;

    if (loading) {
      rootEl.innerHTML = `
        <div class="space-y-8 animate-pulse">
          <div class="page-header page-header-bordered">
            <div class="space-y-3">
              <div class="skeleton-line" style="height: 1rem; width: 7rem;"></div>
              <div class="skeleton-block" style="height: 2rem; width: 16rem;"></div>
            </div>
          </div>
          <div class="space-y-4">
            ${[1, 2, 3].map(() => '<div class="glass-panel" style="height: 5rem; border-radius: 1rem;"></div>').join('')}
          </div>
        </div>
      `;
      return;
    }

    const completedCount = explanations.filter(f => f.explanation).length;

    rootEl.innerHTML = `
      ${project ? `
        <div class="page-header page-header-bordered">
          <div>
            <div class="pill-badge" style="margin-bottom: 0.5rem;">
              ${iconSvg('code', 'icon-sm')}
              <span>Important Files &amp; Walkthrough</span>
            </div>
            <h1 class="page-title">Code Walkthrough</h1>
            <p class="text-slate-400 flex items-center gap-1.5" style="font-size: 0.75rem; margin-top: 0.375rem;">
              <span>Project:</span>
              <a href="/project/${escapeHtml(project.id)}/report" data-link class="text-indigo-400">${escapeHtml(project.project_name)}</a>
            </p>
          </div>

          ${explanations.length > 0 && !generating ? `
            <div class="flex flex-wrap items-center gap-3 action-buttons-row">
              <button type="button" id="exp-regenerate-btn" class="btn btn-secondary btn-sm">
                ${iconSvg('refresh-cw', 'icon-sm')}
                <span>Regenerate Walkthrough</span>
              </button>
              <button type="button" id="exp-print-btn" class="btn btn-primary btn-sm">
                ${iconSvg('download', 'icon-sm')}
                <span>Export PDF</span>
              </button>
              <button type="button" id="exp-download-btn" class="btn btn-secondary btn-sm">
                ${iconSvg('download', 'icon-sm')}
                <span>Download TXT</span>
              </button>
            </div>
          ` : ''}
        </div>
      ` : ''}

      ${error ? `
        <div class="alert-error">
          ${iconSvg('alert-triangle', 'icon-lg text-red-400')}
          <span>${escapeHtml(error)}</span>
        </div>
      ` : ''}

      ${generating ? `
        <div class="glass-panel space-y-4" style="padding: 1.5rem; border-radius: 1rem; border-color: rgba(99,102,241,0.2);">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div class="spinner spinner-sm"></div>
              <span class="text-white" style="font-size: 0.875rem; font-weight: 700;">Analyzing Repository Code Walkthrough</span>
            </div>
            <span class="text-indigo-300" style="font-size: 0.75rem;">${completedCount} of ${explanations.length} files completed</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${explanations.length > 0 ? (completedCount / explanations.length) * 100 : 0}%;"></div>
          </div>
          ${generatingFile ? `<p class="text-slate-400 font-mono truncate" style="font-size: 0.75rem;">Analyzing file: <span class="text-indigo-300">${escapeHtml(generatingFile)}</span></p>` : ''}
        </div>
      ` : ''}

      ${explanations.length === 0 && !generating ? `
        <div class="glass-panel text-center flex flex-col items-center" style="padding: 4rem 1rem; border-radius: 1.5rem;">
          <div class="icon-box icon-box-indigo" style="width: 4rem; height: 4rem; border: 1px solid rgba(99,102,241,0.2); margin-bottom: 1.5rem;">
            ${iconSvg('sparkles', 'icon-2xl')}
          </div>
          <h3 class="text-white" style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem;">Build Your Code Walkthrough Presentation</h3>
          <p class="text-slate-400" style="font-size: 0.75rem; max-width: 24rem; margin-bottom: 2rem; line-height: 1.6;">
            Generate a presentation-ready walkthrough. We will find the most important code files in your codebase and construct viva-ready explanations.
          </p>
          <button type="button" id="exp-generate-btn" class="btn btn-primary btn-sm" style="padding: 0.75rem 1.5rem;">
            ${iconSvg('play', 'icon-sm')}
            <span>Generate Code Walkthrough</span>
          </button>
        </div>
      ` : ''}

      ${explanations.length > 0 ? `
        <div class="space-y-4">
          ${explanations.map((file, index) => {
            const isExpanded = expandedFile === file.file_path;
            const isExplaining = generatingFile === file.file_path;
            const extLabel = file.file_path.includes('.') ? file.file_path.split('.').pop().toUpperCase() : 'FILE';

            return `
              <div class="glass-panel accordion-card ${isExpanded ? 'expanded' : ''}">
                <div class="accordion-header" data-toggle-file="${escapeHtml(file.file_path)}">
                  <div class="flex items-center gap-4" style="min-width: 0; padding-right: 1rem;">
                    <span class="tag" style="width: 1.5rem; height: 1.5rem; border-radius: 9999px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">${index + 1}</span>
                    <div style="min-width: 0;">
                      <span class="text-white font-mono truncate" style="font-size: 0.875rem; font-weight: 600; display: block; max-width: 28rem;" title="${escapeHtml(file.file_path)}">${escapeHtml(file.file_path)}</span>
                      <span class="text-slate-400" style="font-size: 10px; display: block; margin-top: 0.25rem;">${escapeHtml(file.importance_reason || 'Selected for code explanation walkthrough.')}</span>
                    </div>
                  </div>
                  <div class="flex items-center gap-3 flex-shrink-0">
                    <span class="tag" style="${getCategoryStyle(file.file_path)}">${escapeHtml(extLabel)}</span>
                    ${isExplaining ? '<div class="spinner spinner-sm"></div>'
                      : file.explanation ? `<span class="text-emerald-400">${iconSvg('check-circle', 'icon-md')}</span>`
                      : !generating ? '<span class="tag" style="color: #facc15; border-color: rgba(234,179,8,0.2); background: rgba(234,179,8,0.1);">Pending</span>' : ''}
                    <span class="text-slate-500">${iconSvg(isExpanded ? 'chevron-up' : 'chevron-down', 'icon-md')}</span>
                  </div>
                </div>

                ${isExpanded ? `
                  <div class="accordion-body space-y-6">
                    ${!file.explanation && !isExplaining ? `
                      <div class="accordion-pending text-center" style="padding: 2rem;">
                        <p class="text-slate-400" style="font-size: 0.75rem; margin-bottom: 1rem;">No detailed walkthrough generated for this file yet.</p>
                        <button type="button" data-explain-single="${escapeHtml(file.file_path)}" class="btn btn-primary btn-sm">Generate File Explanation</button>
                      </div>
                    ` : ''}

                    ${isExplaining ? `
                      <div class="text-center flex flex-col items-center" style="padding: 3rem 1rem;">
                        <div class="spinner spinner-lg" style="margin-bottom: 1rem;"></div>
                        <h4 class="text-white" style="font-size: 0.75rem; font-weight: 700;">AI Generating Walkthrough Details...</h4>
                        <p class="text-slate-500 font-mono" style="font-size: 10px; margin-top: 0.25rem;">Reading source code token streams and preparing scripts.</p>
                      </div>
                    ` : ''}

                    ${file.explanation && !isExplaining ? `
                      <div class="space-y-6 animate-fade-in">
                        <div class="surface-inset" style="padding: 1rem;">
                          <h4 class="text-indigo-400 uppercase flex items-center gap-1.5" style="font-size: 10px; font-weight: 700; margin-bottom: 0.5rem;">
                            ${iconSvg('book-open', 'icon-sm')}
                            <span>General File Purpose</span>
                          </h4>
                          <p class="text-slate-200" style="font-size: 0.75rem; line-height: 1.6; font-weight: 300;">${escapeHtml(file.file_purpose || '')}</p>
                        </div>

                        <div class="space-y-2">
                          <h4 class="text-indigo-400 uppercase flex items-center gap-1.5" style="font-size: 10px; font-weight: 700;">
                            ${iconSvg('terminal', 'icon-sm')}
                            <span>Logic Breakdown &amp; Flow</span>
                          </h4>
                          <div class="code-preview-box" style="border-radius: 0.75rem; border: 1px solid rgba(255,255,255,0.05);">${escapeHtml(file.explanation)}</div>
                        </div>

                        <div class="glass-panel" style="padding: 1.25rem; border-radius: 0.75rem; border-color: rgba(99,102,241,0.2); background: rgba(99,102,241,0.05);">
                          <div class="flex items-center justify-between" style="border-bottom: 1px solid rgba(99,102,241,0.2); padding-bottom: 0.75rem; margin-bottom: 0.75rem;">
                            <h4 class="text-indigo-300 uppercase flex items-center gap-1.5" style="font-size: 10px; font-weight: 700;">
                              ${iconSvg('sparkles', 'icon-sm text-indigo-400')}
                              <span>What to Say in Slide Presentation</span>
                            </h4>
                            <button type="button" data-copy-script="${file.id}" class="btn btn-ghost btn-sm" style="font-size: 9px; padding: 0.25rem 0.5rem;">
                              ${copiedKey === `script-${file.id}` ? `${iconSvg('check', 'icon-xs text-emerald-400')}<span class="text-emerald-400">Copied</span>` : `${iconSvg('copy', 'icon-xs')}<span>Copy Script</span>`}
                            </button>
                          </div>
                          <p class="quote-box text-slate-200 italic" style="font-size: 0.75rem; line-height: 1.6; padding: 0.875rem;">
                            "${escapeHtml(file.presentation_script || '')}"
                          </p>
                        </div>

                        <div class="surface-inset" style="padding: 1.25rem;">
                          <div class="flex items-center justify-between" style="border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.75rem; margin-bottom: 0.75rem;">
                            <h4 class="text-indigo-400 uppercase flex items-center gap-1.5" style="font-size: 10px; font-weight: 700;">
                              ${iconSvg('help-circle', 'icon-sm')}
                              <span>Possible Viva Examiner Questions</span>
                            </h4>
                            <button type="button" data-copy-viva="${file.id}" class="btn btn-ghost btn-sm" style="font-size: 9px; padding: 0.25rem 0.5rem;">
                              ${copiedKey === `viva-${file.id}` ? `${iconSvg('check', 'icon-xs text-emerald-400')}<span class="text-emerald-400">Copied</span>` : `${iconSvg('copy', 'icon-xs')}<span>Copy Questions</span>`}
                            </button>
                          </div>
                          <div class="code-preview-box" style="border-radius: 0.5rem; padding: 0.875rem;">${escapeHtml(file.viva_questions || '')}</div>
                        </div>

                        <div class="flex justify-end action-buttons-row">
                          <button type="button" data-explain-single="${escapeHtml(file.file_path)}" class="btn btn-ghost btn-sm" style="font-size: 10px;">
                            ${iconSvg('refresh-cw', 'icon-xs')}
                            <span>Regenerate File Analysis</span>
                          </button>
                        </div>
                      </div>
                    ` : ''}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${showConfirmModal ? `
        <div class="modal-backdrop">
          <div class="modal-box text-center space-y-6">
            <div class="icon-box" style="margin: 0 auto; background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.2); color: #fbbf24;">
              ${iconSvg('alert-triangle', 'icon-xl')}
            </div>
            <div class="space-y-2">
              <h3 class="text-white" style="font-size: 1.125rem; font-weight: 700;">Regenerate Walkthrough?</h3>
              <p class="text-slate-400" style="font-size: 0.75rem; line-height: 1.6;">
                Are you sure you want to regenerate all file walkthroughs? This will overwrite the existing AI summaries.
              </p>
            </div>
            <div class="flex items-center gap-3">
              <button type="button" id="exp-modal-cancel" class="btn btn-secondary btn-sm flex-1">Cancel</button>
              <button type="button" id="exp-modal-confirm" class="btn btn-primary btn-sm flex-1">Confirm</button>
            </div>
          </div>
        </div>
      ` : ''}
    `;

    $('#exp-generate-btn', rootEl)?.addEventListener('click', () => handleGenerateWalkthrough(false));
    $('#exp-regenerate-btn', rootEl)?.addEventListener('click', () => {
      showConfirmModal = true;
      render();
    });
    $('#exp-print-btn', rootEl)?.addEventListener('click', () => window.print());
    $('#exp-download-btn', rootEl)?.addEventListener('click', handleDownloadTxt);
    $('#exp-modal-cancel', rootEl)?.addEventListener('click', () => {
      showConfirmModal = false;
      render();
    });
    $('#exp-modal-confirm', rootEl)?.addEventListener('click', () => {
      showConfirmModal = false;
      handleGenerateWalkthrough(true);
    });

    rootEl.querySelectorAll('[data-toggle-file]').forEach((hdr) => {
      hdr.addEventListener('click', () => {
        if (generating) return;
        const fp = hdr.getAttribute('data-toggle-file');
        expandedFile = expandedFile === fp ? '' : fp;
        render();
      });
    });

    rootEl.querySelectorAll('[data-explain-single]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleRegenerateFile(btn.getAttribute('data-explain-single'));
      });
    });

    rootEl.querySelectorAll('[data-copy-script]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fid = Number(btn.getAttribute('data-copy-script'));
        const f = explanations.find(x => x.id === fid);
        if (f) copyWithFeedback(`script-${fid}`, f.presentation_script || '');
      });
    });

    rootEl.querySelectorAll('[data-copy-viva]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fid = Number(btn.getAttribute('data-copy-viva'));
        const f = explanations.find(x => x.id === fid);
        if (f) copyWithFeedback(`viva-${fid}`, f.viva_questions || '');
      });
    });

    if (savedScroll) window.scrollTo(0, savedScroll);
  }

  function copyWithFeedback(key, text) {
    navigator.clipboard.writeText(text);
    copiedKey = key;
    showToast('Copied to clipboard!', 'success');
    render();
    setTimeout(() => {
      if (!isStale()) {
        copiedKey = '';
        render();
      }
    }, 2000);
  }

  async function handleGenerateWalkthrough(forceRegenerate = false) {
    try {
      generating = true;
      error = '';
      render();

      const data = await ApiService.post(`/repo/projects/${id}/important-files/generate${forceRegenerate ? '?regenerate=true' : ''}`);
      if (isStale()) return;

      explanations = data;
      if (data.length > 0) expandedFile = data[0].file_path;
      render();

      for (let i = 0; i < data.length; i++) {
        if (isStale()) return;
        const file = data[i];
        if (forceRegenerate || !file.explanation) {
          generatingFile = file.file_path;
          render();
          const updated = await ApiService.post(`/repo/code/${id}/explain-file`, {
            file_path: file.file_path
          });
          explanations = explanations.map(f => f.file_path === file.file_path ? updated : f);
          render();
        }
      }
      showToast('AI walkthrough generated successfully!', 'success');
    } catch (err) {
      console.error(err);
      error = err.message || 'Failed to generate code walkthrough. Check your GEMINI_API_KEY environment config.';
      showToast('Failed to generate walkthrough.', 'error');
    } finally {
      generating = false;
      generatingFile = '';
      render();
    }
  }

  async function handleRegenerateFile(filePath) {
    try {
      generatingFile = filePath;
      render();
      const updated = await ApiService.post(`/repo/code/${id}/explain-file`, { file_path: filePath });
      if (isStale()) return;
      explanations = explanations.map(f => f.file_path === filePath ? updated : f);
      expandedFile = filePath;
      showToast(`Analysis for ${filePath.split('/').pop()} completed!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to explain file.', 'error');
    } finally {
      generatingFile = '';
      render();
    }
  }

  render();

  try {
    const [projData, expData] = await Promise.all([
      ApiService.get(`/repo/projects/${id}`),
      ApiService.get(`/repo/projects/${id}/important-files`)
    ]);
    if (isStale()) return;
    project = projData;
    explanations = expData;
    if (expData.length > 0) expandedFile = expData[0].file_path;
  } catch (err) {
    console.error(err);
    error = err.message || 'Failed to fetch code explanations';
  } finally {
    loading = false;
    render();
  }
}
