/* ============================================================
   Features Page Controller (Vanilla JS)
   ============================================================ */

import { mountTemplate, escapeHtml, $ } from '../utils/dom.js';
import { iconSvg } from '../utils/icons.js';
import { renderNavbar } from '../components/navbar.js';
import { getAuth } from '../state/auth.js';
import { navigate } from '../router.js';

const FEATURE_DETAILS = {
  overview: {
    title: "About Project Defense AI",
    tagline: "Your ultimate copilot for college engineering defenses.",
    desc: "Project Defense AI is a state-of-the-art platform designed to help computer science and engineering students defend their final-year projects with confidence. By analyzing your GitHub repository, the platform automatically generates everything you need—from structural breakdowns and technical viva questions to slide-ready speech scripts and code walkthroughs.",
    bullets: [
      "Eliminate defense anxiety with targeted examiner question prep.",
      "Gain deep clarity on code modules written by team members.",
      "Save dozens of hours of manual script drafting.",
      "Identify and patch architectural weaknesses before the defense."
    ],
    icon: "shield",
    color: "text-indigo-400"
  },
  analyzer: {
    title: "GitHub Repository Analyzer",
    tagline: "Deep code indexing and structure mapping.",
    desc: "Connect your repository or use a public GitHub link. The platform's analyzer scans your project files, parses folder hierarchies, identifies used frameworks, APIs, databases, and dependencies, and maps their relationships. It automatically lists the tech stack and metrics for your dashboard.",
    bullets: [
      "Supports JavaScript/TypeScript, Python, and SQL codebases.",
      "Extracts database configurations, APIs, and folder architecture.",
      "Generates clean, customized tech stack badges for your dashboard.",
      "Fully supports unauthenticated public repository parsing."
    ],
    icon: "cpu",
    color: "text-cyan-400"
  },
  viva: {
    title: "Viva Practice Simulator",
    tagline: "Simulated examiner sessions with instant feedback.",
    desc: "Practice with a minimum of 10 comprehensive, project-specific viva questions covering database decisions, CORS, session management, framework choices, and scaling limitations. Submit your answers and receive instant grading (A, B, C, F) alongside detailed feedback.",
    bullets: [
      "Realistic questions modeled after actual external examiner rubrics.",
      "AI evaluation checks for technical accuracy and depth.",
      "Saves your practice history so you can track improvements.",
      "Provides exact sample answers to help you study."
    ],
    icon: "message-square",
    color: "text-purple-400"
  },
  script: {
    title: "Presentation Scripting",
    tagline: "Ready-to-use slide speech notes of any length.",
    desc: "Never stutter during your presentation. Generate complete spoken scripts matching your project structure. Choose from 1-minute, 3-minute, 5-minute, or 10-minute speech lengths, or view section-by-section drafts covering Problem Statement, Tech Stack, and Conclusion.",
    bullets: [
      "Deterministic scripts adjusted for selected speech duration.",
      "Includes slide transition cues to keep you in sync.",
      "Covers key technical architecture and databases natively.",
      "Copy, download, or print scripts for offline reference."
    ],
    icon: "file-text",
    color: "text-emerald-400"
  },
  walkthrough: {
    title: "Code Walkthrough & Explainer",
    tagline: "Line-by-line logic breakdown of important files.",
    desc: "Struggling to explain complex code? The Code Explainer lists all primary source files and generates human-readable guides detailing imports, component state, functions, and database schemas. It outlines the responsibilities of each file within the project.",
    bullets: [
      "Scans Python and JavaScript files for functions and structures.",
      "Explains React hook usages, route handlers, and DB mappings.",
      "Provides spoken transitions to explain code in front of examiners.",
      "Helps you understand code written by other team members."
    ],
    icon: "code",
    color: "text-amber-400"
  },
  score: {
    title: "Defense Score Matrix",
    tagline: "Grading rubrics evaluated by AI.",
    desc: "Find out how an external examiner would score your project. The Defense Score Matrix evaluates your repository against four key pillars: System Architecture, Database Design, Code Quality, and UI/UX. It highlights code smells, missing parameters, and performance issues.",
    bullets: [
      "Provides detailed project scorecards out of 50 points.",
      "Identifies security vulnerabilities and styling mismatches.",
      "Generates tailored action items to improve your score.",
      "Full printable PDF scorecard report for reference."
    ],
    icon: "trophy",
    color: "text-red-400"
  }
};

export async function renderFeaturesPage(appEl, _params, isStale) {
  await mountTemplate(appEl, '/pages/features.html');
  if (isStale()) return;

  await renderNavbar('#navbar-slot');
  if (isStale()) return;

  let activeTab = 'overview';
  const tabListEl = $('#features-tab-list', appEl);
  const detailEl = $('#features-detail-panel', appEl);

  function renderTabs() {
    if (!tabListEl) return;
    tabListEl.innerHTML = Object.keys(FEATURE_DETAILS).map((key) => {
      const item = FEATURE_DETAILS[key];
      const isActive = activeTab === key;
      return `
        <button type="button" data-feature-tab="${key}" class="features-tab-btn ${isActive ? 'active' : ''}">
          <span class="tag" style="padding: 0.375rem; border-radius: 0.5rem;">
            ${iconSvg(item.icon, `icon-md ${isActive ? item.color : 'text-slate-500'}`)}
          </span>
          <span>${escapeHtml(item.title)}</span>
        </button>
      `;
    }).join('');

    tabListEl.querySelectorAll('[data-feature-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-feature-tab');
        renderTabs();
        renderDetail();
      });
    });
  }

  function renderDetail() {
    if (!detailEl) return;
    const data = FEATURE_DETAILS[activeTab];
    detailEl.innerHTML = `
      <div class="space-y-6 animate-fade-in">
        <div class="flex items-center gap-4" style="border-bottom: 1px solid rgba(255,255,255,0.05); padding-bottom: 1.25rem;">
          <div style="background: #0f172a; padding: 0.875rem; border-radius: 1rem; border: 1px solid rgba(255,255,255,0.1);">
            ${iconSvg(data.icon, `icon-xl ${data.color}`)}
          </div>
          <div>
            <h2 class="text-white" style="font-size: 1.5rem; font-weight: 700;">${escapeHtml(data.title)}</h2>
            <p class="${data.color} uppercase" style="font-size: 0.75rem; font-weight: 600; letter-spacing: 0.05em; margin-top: 0.25rem;">
              ${escapeHtml(data.tagline)}
            </p>
          </div>
        </div>

        <p class="text-slate-300" style="font-size: 0.95rem; line-height: 1.65; font-weight: 300;">
          ${escapeHtml(data.desc)}
        </p>

        <div class="space-y-4" style="padding-top: 1rem; border-top: 1px solid rgba(255,255,255,0.05);">
          <h4 class="text-slate-400 uppercase" style="font-size: 0.75rem; font-weight: 700; letter-spacing: 0.05em;">
            Key Capabilities &amp; Deliverables
          </h4>
          <div class="grid-2" style="gap: 1rem;">
            ${data.bullets.map((b) => `
              <div class="bullet-card">
                <span class="text-indigo-400">${iconSvg('check-circle', 'icon-lg')}</span>
                <span class="text-slate-300" style="font-size: 0.75rem; line-height: 1.55; font-weight: 500;">${escapeHtml(b)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  renderTabs();
  renderDetail();

  const ctaLink = $('#features-cta-link', appEl);
  if (ctaLink) {
    ctaLink.setAttribute('href', getAuth().isAuthenticated ? '/dashboard' : '/signup');
  }

  $('#features-demo-btn', appEl)?.addEventListener('click', () => {
    localStorage.setItem('activeProjectId', 'demo-project');
    localStorage.setItem('demoLoaded', 'true');
    if (getAuth().isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  });
}
