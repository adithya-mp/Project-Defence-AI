import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { 
  Shield, 
  Cpu, 
  MessageSquare, 
  FileText, 
  Code, 
  Trophy, 
  CheckCircle, 
  Play, 
  ArrowRight,
  Sparkles
} from 'lucide-react';

const FeaturesPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  const featureDetails = {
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
      icon: Shield,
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
      icon: Cpu,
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
      icon: MessageSquare,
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
      icon: FileText,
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
      icon: Code,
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
      icon: Trophy,
      color: "text-red-400"
    }
  };

  const handleDemoClick = () => {
    localStorage.setItem('activeProjectId', 'demo-project');
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
      <Navbar />

      <main className="flex-1 py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-12">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center space-x-2 bg-indigo-500/10 border border-indigo-500/20 px-3.5 py-1.5 rounded-full text-indigo-400 text-xs font-semibold">
            <Sparkles className="h-4 w-4" />
            <span>Platform Capabilities</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-none">
            Project Defense <span className="text-gradient">Features</span>
          </h1>
          <p className="text-slate-400 text-sm md:text-base leading-relaxed font-light">
            Explore the powerful technical modules and automated analyzers Project Defense AI uses to generate your comprehensive project guide and prepare you for external examiners.
          </p>
        </div>

        {/* Tabbed Layout */}
        <div className="grid md:grid-cols-12 gap-8 items-start">
          {/* Tabs Navigation */}
          <div className="md:col-span-4 bg-slate-900/50 border border-white/5 p-4 rounded-2xl space-y-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-3 mb-3">
              Explore Modules
            </h3>
            {Object.keys(featureDetails).map((key) => {
              const item = featureDetails[key];
              const Icon = item.icon;
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`w-full flex items-center space-x-4 px-4 py-3.5 rounded-xl text-left text-sm font-medium transition-all duration-200 border ${
                    isActive 
                      ? 'bg-indigo-650/10 border-indigo-500/30 text-indigo-200 shadow-[0_0_15px_rgba(99,102,241,0.05)]' 
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border-transparent'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg ${isActive ? 'bg-indigo-500/10' : 'bg-slate-950/40'}`}>
                    <Icon className={`h-4.5 w-4.5 flex-shrink-0 ${isActive ? item.color : 'text-slate-500'}`} />
                  </div>
                  <span>{item.title}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Display */}
          <div className="md:col-span-8 bg-slate-900/40 border border-white/5 rounded-2xl p-6 md:p-8 space-y-6 shadow-xl relative overflow-hidden min-h-[400px]">
            {/* Ambient background glow */}
            <div className="absolute -top-1/4 -right-1/4 w-[300px] h-[300px] bg-indigo-500/5 rounded-full blur-[80px] pointer-events-none"></div>
            
            {(() => {
              const activeData = featureDetails[activeTab];
              const ActiveIcon = activeData.icon;
              return (
                <div className="space-y-6 animate-fade-in">
                  <div className="flex items-center space-x-4 border-b border-white/5 pb-5">
                    <div className="bg-slate-900 p-3.5 rounded-2xl border border-white/10 shadow-inner">
                      <ActiveIcon className={`h-7 w-7 ${activeData.color}`} />
                    </div>
                    <div>
                      <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">{activeData.title}</h2>
                      <p className={`text-xs font-semibold uppercase tracking-wider ${activeData.color} mt-1`}>{activeData.tagline}</p>
                    </div>
                  </div>

                  <p className="text-slate-300 text-sm md:text-base leading-relaxed font-light">
                    {activeData.desc}
                  </p>

                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Key Capabilities & Deliverables
                    </h4>
                    <div className="grid sm:grid-cols-2 gap-4">
                      {activeData.bullets.map((bullet, idx) => (
                        <div key={idx} className="flex items-start space-x-3 bg-slate-950/45 p-4 rounded-xl border border-white/5 hover:border-white/10 transition-colors">
                          <CheckCircle className="h-5 w-5 text-indigo-400 flex-shrink-0 mt-0.5" />
                          <span className="text-xs text-slate-300 leading-relaxed font-medium">{bullet}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Call To Action Box */}
        <div className="glass-panel p-8 rounded-3xl border border-white/10 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-transparent to-cyan-500/10 pointer-events-none"></div>
          <div className="relative z-10 text-center md:text-left space-y-2 max-w-2xl">
            <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight">Ready to Try Project Defense AI?</h3>
            <p className="text-slate-400 text-xs md:text-sm font-light">
              Connect your own GitHub project or spin up our loaded Demo Project to preview all metrics, scripts, and practice cards instantly.
            </p>
          </div>
          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <button
              onClick={handleDemoClick}
              className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-200 font-semibold text-xs px-6 py-3.5 rounded-xl transition-all shadow-sm duration-300 hover:-translate-y-0.5"
            >
              <Play className="h-4 w-4 fill-slate-300 text-slate-300" />
              <span>Explore Demo Project</span>
            </button>
            <Link
              to={isAuthenticated ? "/dashboard" : "/signup"}
              className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-6 py-3.5 rounded-xl shadow-[0_4px_20px_rgba(99,102,241,0.3)] hover:shadow-[0_4px_25px_rgba(99,102,241,0.5)] transition-all duration-300 hover:-translate-y-0.5 group"
            >
              <span>Get Started Free</span>
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 border-t border-white/5 bg-slate-950/80 text-center text-slate-500 text-sm mt-12">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 Project Defense AI. Built for engineering excellence.</p>
        </div>
      </footer>
    </div>
  );
};

export default FeaturesPage;
