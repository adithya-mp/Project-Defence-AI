/* ============================================================
   Project Score & Grade Page Controller (Vanilla JS)
   ============================================================ */

import ApiService from '../services/api.js';
import { showToast } from '../state/toast.js';
import { mountTemplate, escapeHtml, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { renderNavbar } from '../components/navbar.js';
import { renderSidebar } from '../components/sidebar.js';

function getGradeTheme(label) {
  const l = (label || '').toLowerCase();
  if (l === 'excellent') return { ringClass: 'score-ring-excellent', badgeStyle: 'background: rgba(16,185,129,0.1); color: #34d399; border-color: rgba(16,185,129,0.2);' };
  if (l === 'good') return { ringClass: 'score-ring-good', badgeStyle: 'background: rgba(99,102,241,0.1); color: #818cf8; border-color: rgba(99,102,241,0.2);' };
  if (l === 'average') return { ringClass: 'score-ring-average', badgeStyle: 'background: rgba(245,158,11,0.1); color: #fbbf24; border-color: rgba(245,158,11,0.2);' };
  return { ringClass: 'score-ring-poor', badgeStyle: 'background: rgba(244,63,94,0.1); color: #fb7185; border-color: rgba(244,63,94,0.2);' };
}

export async function renderScorePage(appEl, params, isStale) {
  const { id } = params;
  await mountTemplate(appEl, '/pages/score.html');
  if (isStale()) return;

  await Promise.all([
    renderNavbar('#navbar-slot'),
    renderSidebar('#sidebar-slot', id)
  ]);
  if (isStale()) return;

  localStorage.setItem('activeProjectId', id);
  const rootEl = $('#score-root', appEl);

  let project = null;
  let scoreData = null;
  let loading = true;
  let generating = false;
  let error = '';
  let copied = false;
  let showConfirmModal = false;

  function handleDownloadReport() {
    if (!scoreData || !project) return;
    const reportText = `PROJECT DEFENSE AI - GRADE EVALUATION REPORT
==================================================
Project: ${project.project_name}
Owner: ${project.repo_owner}/${project.repo_name}
Generated: ${new Date(scoreData.created_at).toLocaleString()}
--------------------------------------------------
PREDICTED SCORE: ${scoreData.predicted_score}/50
GRADE LEVEL: ${scoreData.grade_label.toUpperCase()}

STRENGTHS:
${scoreData.strengths.map(s => `- ${s}`).join('\n')}

WEAKNESSES:
${scoreData.weaknesses.map(w => `- ${w}`).join('\n')}

MISSING FEATURES:
${scoreData.missing_features.map(m => `- ${m}`).join('\n')}

IMPROVEMENT ROADMAP:
${scoreData.improvement_plan.map((p, idx) => `${idx + 1}. ${p}`).join('\n')}

QUICK FIXES (Under 1 hour):
${scoreData.quick_fixes.map(q => `- ${q}`).join('\n')}

ADVANCED ARCHITECTURAL IMPROVEMENTS:
${scoreData.advanced_improvements.map(a => `- ${a}`).join('\n')}

FINAL EXAMINER RECOMMENDATION:
${scoreData.final_recommendation}
==================================================
`;

    const element = document.createElement('a');
    const file = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = `${project.project_name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_scorecard.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    showToast('Scorecard TXT download started!', 'success');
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
          <div class="glass-panel" style="height: 9rem; border-radius: 1rem;"></div>
          <div class="grid-2">
            <div class="glass-panel" style="height: 12rem; border-radius: 1rem;"></div>
            <div class="glass-panel" style="height: 12rem; border-radius: 1rem;"></div>
          </div>
        </div>
      `;
      return;
    }

    const hasAnalysis = project && project.analysis;
    const gradeTheme = scoreData ? getGradeTheme(scoreData.grade_label) : null;
    const scorePercent = scoreData ? Math.round((scoreData.predicted_score / 50) * 100) : 0;

    rootEl.innerHTML = `
      ${project ? `
        <div class="page-header page-header-bordered">
          <div>
            <div class="pill-badge" style="margin-bottom: 0.5rem;">
              ${iconSvg('award', 'icon-sm')}
              <span>Academic Rubrics &amp; Grade Calculator</span>
            </div>
            <h1 class="page-title">Project Defense Scorecard</h1>
            <p class="text-slate-400 flex items-center gap-1.5" style="font-size: 0.75rem; margin-top: 0.375rem;">
              <span>Project:</span>
              <a href="/project/${escapeHtml(project.id)}/report" data-link class="text-indigo-400">${escapeHtml(project.project_name)}</a>
            </p>
          </div>

          ${scoreData && !generating ? `
            <div class="flex flex-wrap items-center gap-3 action-buttons-row">
              <button type="button" id="score-reeval-btn" class="btn btn-secondary btn-sm">
                ${iconSvg('refresh-cw', 'icon-sm')}
                <span>Re-evaluate Score</span>
              </button>
              <button type="button" id="score-print-btn" class="btn btn-secondary btn-sm">
                ${iconSvg('printer', 'icon-sm')}
                <span>Export PDF</span>
              </button>
              <button type="button" id="score-download-btn" class="btn btn-primary btn-sm">
                ${iconSvg('download', 'icon-sm')}
                <span>Download Report Card</span>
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

      ${project && !hasAnalysis && !scoreData ? `
        <div class="glass-panel text-center space-y-6" style="padding: 4rem 2rem; border-radius: 1.5rem;">
          <div class="icon-box icon-box-indigo" style="margin: 0 auto; width: 4rem; height: 4rem; border: 1px solid rgba(99,102,241,0.2);">
            ${iconSvg('alert-triangle', 'icon-2xl')}
          </div>
          <h2 class="text-white" style="font-size: 1.25rem; font-weight: 700;">Project Analysis Required</h2>
          <p class="text-slate-400" style="font-size: 0.75rem; max-width: 24rem; margin: 0 auto; line-height: 1.6;">
            Before calculating the predicted score, the system needs to evaluate your codebase features and build summaries first.
          </p>
          <div>
            <a href="/project/${escapeHtml(project.id)}/report" data-link class="btn btn-primary btn-sm">
              ${iconSvg('sparkles', 'icon-sm')}
              <span>Run Project Analysis</span>
            </a>
          </div>
        </div>
      ` : generating ? `
        <div class="glass-panel text-center flex flex-col items-center animate-pulse" style="padding: 4rem 2rem; border-radius: 1rem; border-color: rgba(99,102,241,0.2);">
          <div class="spinner spinner-lg" style="margin-bottom: 1.5rem;"></div>
          <h3 class="text-white" style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem;">Calculating Grade Matrix</h3>
          <p class="text-slate-400" style="font-size: 0.75rem; max-width: 24rem;">
            Connecting to Gemini to analyze your problem statement, solution modules, front/backend code quality, schemas, and test configs. Predicting academic score out of 50...
          </p>
        </div>
      ` : ''}

      ${project && hasAnalysis && !scoreData && !generating ? `
        <div class="glass-panel text-center flex flex-col items-center" style="padding: 4rem 1rem; border-radius: 1.5rem;">
          <div class="icon-box icon-box-indigo" style="width: 4rem; height: 4rem; border: 1px solid rgba(99,102,241,0.2); margin-bottom: 1.5rem;">
            ${iconSvg('award', 'icon-2xl')}
          </div>
          <h3 class="text-white" style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem;">Predict Your Defense Score</h3>
          <p class="text-slate-400" style="font-size: 0.75rem; max-width: 24rem; margin-bottom: 2rem; line-height: 1.6;">
            Evaluate your repository codebase against 14 key academic criteria (security, modularity, DB schemas, deployment readiness, tests) and receive suggestions.
          </p>
          <button type="button" id="score-generate-btn" class="btn btn-primary btn-sm" style="padding: 0.75rem 1.5rem;">
            ${iconSvg('play', 'icon-sm')}
            <span>Generate Project Score</span>
          </button>
        </div>
      ` : ''}

      ${project && scoreData && !generating ? `
        <div class="space-y-8">
          <div class="glass-panel flex flex-wrap items-center gap-8" style="padding: 1.5rem; border-radius: 1rem; background: linear-gradient(90deg, rgba(30,27,75,0.2), transparent);">
            <div class="score-ring ${gradeTheme.ringClass}">
              <span style="font-size: 1.875rem; font-weight: 900;">${scoreData.predicted_score}</span>
              <span class="text-slate-400" style="font-size: 10px; font-weight: 700; border-top: 1px solid rgba(255,255,255,0.1); margin-top: 0.25rem; padding-top: 0.125rem; width: 3.5rem; text-align: center;">out of 50</span>
            </div>

            <div class="space-y-3 flex-1" style="min-width: 240px;">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-white" style="font-size: 1.25rem; font-weight: 900;">Project Grade Status</h2>
                <span class="tag uppercase" style="${gradeTheme.badgeStyle} padding: 0.2rem 0.625rem;">${escapeHtml(scoreData.grade_label)}</span>
              </div>
              <p class="text-slate-300" style="font-size: 0.75rem; line-height: 1.6; font-weight: 300; max-width: 36rem;">
                Your codebase has been audited across 14 grading guidelines. We predicted this score based on standard academic rubrics. Review the fixes below to secure a perfect grade!
              </p>
              <div class="progress-track" style="max-width: 28rem;">
                <div class="progress-fill" style="width: ${scorePercent}%;"></div>
              </div>
            </div>
          </div>

          <div class="glass-panel space-y-4" style="padding: 1.5rem; border-radius: 1rem; border-color: rgba(99,102,241,0.15); background: rgba(99,102,241,0.05);">
            <div class="flex items-center justify-between" style="border-bottom: 1px solid rgba(99,102,241,0.1); padding-bottom: 0.75rem;">
              <h3 class="text-white flex items-center gap-2" style="font-size: 0.875rem; font-weight: 800;">
                ${iconSvg('trophy', 'icon-md text-indigo-400')}
                <span>Examiner's Final Recommendation</span>
              </h3>
              <button type="button" id="score-copy-btn" class="btn btn-ghost btn-sm" style="font-size: 10px; padding: 0.25rem 0.5rem;">
                ${copied ? `${iconSvg('check', 'icon-xs text-emerald-400')}<span class="text-emerald-400">Copied</span>` : `${iconSvg('copy', 'icon-xs')}<span>Copy</span>`}
              </button>
            </div>
            <p class="text-slate-300 whitespace-pre-line" style="font-size: 0.75rem; line-height: 1.65; font-weight: 300;">${escapeHtml(scoreData.final_recommendation)}</p>
          </div>

          <div class="grid-2">
            <div class="glass-panel" style="padding: 1.5rem; border-radius: 1rem; border-color: rgba(16,185,129,0.1);">
              <h3 class="text-emerald-400 uppercase flex items-center gap-1.5" style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.75rem; margin-bottom: 1rem;">
                ${iconSvg('shield-check', 'icon-md')}
                <span>Strengths of Codebase</span>
              </h3>
              <ul class="space-y-3">
                ${(scoreData.strengths || []).map(str => `
                  <li class="flex items-start gap-2.5 text-slate-300" style="font-size: 0.75rem;">
                    <span class="text-emerald-400" style="margin-top: 2px;">${iconSvg('check-circle-2', 'icon-md')}</span>
                    <span style="font-weight: 300;">${escapeHtml(str)}</span>
                  </li>
                `).join('')}
              </ul>
            </div>

            <div class="glass-panel" style="padding: 1.5rem; border-radius: 1rem; border-color: rgba(244,63,94,0.1);">
              <h3 class="text-rose-400 uppercase flex items-center gap-1.5" style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.75rem; margin-bottom: 1rem;">
                ${iconSvg('alert-triangle', 'icon-md')}
                <span>Examiner Concerns / Weaknesses</span>
              </h3>
              <ul class="space-y-3">
                ${(scoreData.weaknesses || []).map(weak => `
                  <li class="flex items-start gap-2.5 text-slate-300" style="font-size: 0.75rem;">
                    <span class="text-rose-400" style="margin-top: 2px;">${iconSvg('alert-triangle', 'icon-md')}</span>
                    <span style="font-weight: 300;">${escapeHtml(weak)}</span>
                  </li>
                `).join('')}
              </ul>
            </div>
          </div>

          <div class="glass-panel space-y-4" style="padding: 1.5rem; border-radius: 1rem;">
            <h3 class="text-white uppercase flex items-center gap-2" style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.75rem;">
              ${iconSvg('bar-chart-3', 'icon-md text-indigo-400')}
              <span>Structured Improvement Plan</span>
            </h3>
            <div class="roadmap-timeline space-y-6">
              ${(scoreData.improvement_plan || []).map((step, idx) => `
                <div class="roadmap-step">
                  <div class="roadmap-dot">${idx + 1}</div>
                  <p class="text-slate-300" style="font-size: 0.75rem; font-weight: 300; line-height: 1.6;">${escapeHtml(step)}</p>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="grid-2">
            <div class="glass-panel space-y-4" style="padding: 1.5rem; border-radius: 1rem;">
              <h3 class="text-white uppercase flex items-center gap-2" style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.75rem;">
                ${iconSvg('clock', 'icon-md text-indigo-400')}
                <span>Quick Code Fixes (Under 1 hour)</span>
              </h3>
              <ul class="space-y-3">
                ${(scoreData.quick_fixes || []).map(fix => `
                  <li class="flex items-start gap-2.5 text-slate-300" style="font-size: 0.75rem;">
                    <span style="width: 6px; height: 6px; border-radius: 9999px; background: #818cf8; margin-top: 7px; flex-shrink: 0;"></span>
                    <span style="font-weight: 300;">${escapeHtml(fix)}</span>
                  </li>
                `).join('')}
              </ul>
            </div>

            <div class="glass-panel space-y-4" style="padding: 1.5rem; border-radius: 1rem;">
              <h3 class="text-white uppercase flex items-center gap-2" style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.75rem;">
                ${iconSvg('cpu', 'icon-md text-indigo-400')}
                <span>Advanced Architectural Enhancements</span>
              </h3>
              <ul class="space-y-3">
                ${(scoreData.advanced_improvements || []).map(adv => `
                  <li class="flex items-start gap-2.5 text-slate-300" style="font-size: 0.75rem;">
                    <span style="width: 6px; height: 6px; border-radius: 9999px; background: #818cf8; margin-top: 7px; flex-shrink: 0;"></span>
                    <span style="font-weight: 300;">${escapeHtml(adv)}</span>
                  </li>
                `).join('')}
              </ul>
            </div>
          </div>

          ${(scoreData.missing_features || []).length > 0 ? `
            <div class="glass-panel space-y-4" style="padding: 1.5rem; border-radius: 1rem;">
              <h3 class="text-white uppercase flex items-center gap-2" style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 0.75rem;">
                ${iconSvg('git-branch', 'icon-md text-indigo-400')}
                <span>Absent Features / Recommended Checklists</span>
              </h3>
              <div class="grid-2" style="gap: 0.75rem;">
                ${scoreData.missing_features.map(feat => `
                  <div class="checklist-row" style="justify-content: flex-start; gap: 0.625rem;">
                    <span style="width: 0.5rem; height: 0.5rem; border: 1px solid #334155; border-radius: 2px; flex-shrink: 0;"></span>
                    <span class="text-slate-400 truncate" style="font-size: 0.75rem; font-weight: 300;">${escapeHtml(feat)}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      ` : ''}

      ${showConfirmModal ? `
        <div class="modal-backdrop">
          <div class="modal-box space-y-4">
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-3">
                <div class="icon-box-sm" style="margin-bottom: 0; background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.2); color: #fbbf24;">
                  ${iconSvg('refresh-cw', 'icon-lg')}
                </div>
                <div>
                  <h3 class="text-white" style="font-size: 0.875rem; font-weight: 700;">Re-evaluate Score?</h3>
                  <p class="text-slate-400" style="font-size: 11px;">This will overwrite the current score.</p>
                </div>
              </div>
              <button type="button" id="score-modal-close" class="btn btn-ghost btn-icon" style="border: none; background: transparent;">${iconSvg('x', 'icon-md')}</button>
            </div>
            <p class="text-slate-400" style="font-size: 0.75rem; line-height: 1.6;">
              Running a new evaluation will replace the existing scorecard with fresh AI analysis. This may take up to 30 seconds.
            </p>
            <div class="flex gap-3">
              <button type="button" id="score-modal-cancel" class="btn btn-secondary btn-sm flex-1">Cancel</button>
              <button type="button" id="score-modal-confirm" class="btn btn-primary btn-sm flex-1">Re-evaluate</button>
            </div>
          </div>
        </div>
      ` : ''}
    `;

    $('#score-generate-btn', rootEl)?.addEventListener('click', handleGenerateScore);
    $('#score-reeval-btn', rootEl)?.addEventListener('click', () => {
      showConfirmModal = true;
      render();
    });
    $('#score-print-btn', rootEl)?.addEventListener('click', () => {
      window.print();
      showToast('Opening print dialog for PDF export...', 'info');
    });
    $('#score-download-btn', rootEl)?.addEventListener('click', handleDownloadReport);
    $('#score-copy-btn', rootEl)?.addEventListener('click', () => {
      if (!scoreData) return;
      navigator.clipboard.writeText(scoreData.final_recommendation);
      copied = true;
      showToast('Copied recommendation to clipboard!', 'success');
      render();
      setTimeout(() => {
        if (!isStale()) {
          copied = false;
          render();
        }
      }, 2000);
    });

    const closeModal = () => {
      showConfirmModal = false;
      render();
    };
    $('#score-modal-close', rootEl)?.addEventListener('click', closeModal);
    $('#score-modal-cancel', rootEl)?.addEventListener('click', closeModal);
    $('#score-modal-confirm', rootEl)?.addEventListener('click', () => {
      showConfirmModal = false;
      handleGenerateScore();
    });

    if (savedScroll) window.scrollTo(0, savedScroll);
  }

  async function handleGenerateScore() {
    try {
      generating = true;
      error = '';
      render();

      const result = await ApiService.post(`/score/${id}/generate`);
      if (isStale()) return;
      scoreData = result;
      showToast('Score calculated successfully!', 'success');
    } catch (err) {
      console.error(err);
      error = err.message || 'Failed to generate project evaluation score. Make sure the project analysis is run first.';
      showToast('Failed to calculate score.', 'error');
    } finally {
      generating = false;
      render();
    }
  }

  render();

  try {
    const projData = await ApiService.get(`/repo/projects/${id}`);
    if (isStale()) return;
    project = projData;

    try {
      scoreData = await ApiService.get(`/score/${id}`);
    } catch (err) {
      if (err.status === 404) {
        scoreData = null;
      } else {
        throw err;
      }
    }
  } catch (err) {
    console.error(err);
    error = err.message || 'Failed to load project evaluation score.';
  } finally {
    loading = false;
    render();
  }
}
