import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { 
  ArrowRight, 
  ShieldAlert, 
  CheckCircle, 
  Zap, 
  Play, 
  HelpCircle, 
  Code, 
  BookOpen, 
  Clock, 
  Trophy,
  FileText
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const handleDemoClick = () => {
    // Set a demo project in local storage and navigate to report/dashboard
    localStorage.setItem('activeProjectId', 'demo-project');
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 overflow-x-hidden text-slate-100 flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 md:pt-32 md:pb-36 flex items-center justify-center">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>
        <div className="absolute top-1/3 left-1/3 w-[300px] h-[300px] bg-cyan-500/10 rounded-full blur-[100px] pointer-events-none"></div>
        
        <div className="max-w-5xl mx-auto px-4 text-center relative z-10">
          <div className="inline-flex items-center space-x-2 bg-indigo-500/10 border border-indigo-500/25 rounded-full px-4 py-1.5 mb-6 text-indigo-300 text-sm font-medium animate-fade-in shadow-[0_0_15px_rgba(99,102,241,0.1)]">
            <Zap className="h-4 w-4 fill-indigo-400" />
            <span>AI-Powered Engineering Viva & Presentation Prep</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white mb-6 leading-tight">
            Defend Your Project <br className="hidden md:inline" />
            With <span className="text-gradient">Confidence</span>
          </h1>

          <p className="text-lg md:text-xl text-slate-300 max-w-3xl mx-auto mb-10 leading-relaxed font-light">
            Upload your GitHub project and get project explanation, viva questions, code walkthrough, presentation script, and improvement suggestions instantly.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={isAuthenticated ? "/dashboard" : "/signup"}
              className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-8 py-4 rounded-xl shadow-[0_4px_30px_rgba(99,102,241,0.4)] hover:shadow-[0_4px_35px_rgba(99,102,241,0.6)] transition-all duration-300 hover:-translate-y-1 group"
            >
              <span>Get Started</span>
              <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <button
              onClick={handleDemoClick}
              className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/50 hover:bg-slate-800 text-slate-200 font-semibold px-8 py-4 rounded-xl transition-all duration-300 hover:-translate-y-1 shadow-sm"
            >
              <Play className="h-4 w-4 fill-slate-300" />
              <span>Analyze Demo Project</span>
            </button>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section id="problem" className="py-20 border-t border-white/5 bg-slate-900/20 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">The Student Struggle</h2>
            <p className="text-slate-400 max-w-xl mx-auto text-base">Preparing for college project defenses can be stressful. Students frequently run into critical bottlenecks.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="glass-panel p-8 rounded-2xl relative overflow-hidden group hover:border-red-500/20 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center mb-6">
                <ShieldAlert className="h-6 w-6 text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Viva Anxiety</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Fear of being asked unexpected or difficult code questions by external examiners, with no direct way to practice mock questions tailored to your actual codebase.
              </p>
            </div>

            <div className="glass-panel p-8 rounded-2xl relative overflow-hidden group hover:border-red-500/20 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center mb-6">
                <Code className="h-6 w-6 text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Code Explanations</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Struggling to describe legacy structures, design patterns, database architectures, or libraries you integrated during the project development lifecycle.
              </p>
            </div>

            <div className="glass-panel p-8 rounded-2xl relative overflow-hidden group hover:border-red-500/20 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center mb-6">
                <FileText className="h-6 w-6 text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Presentation Flow</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Unsure how to frame the slides, write structured presentation notes, or highlight key technical challenges and achievements in the allocated 10-15 minute time limit.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section id="solution" className="py-20 border-t border-white/5 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1 mb-6 text-emerald-400 text-xs font-semibold">
                <CheckCircle className="h-3 w-3" />
                <span>The Ultimate Solution</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-6 leading-tight">
                Get Ready to Defend with <span className="text-gradient">Project Defense AI</span>
              </h2>
              <p className="text-slate-300 text-base mb-8 leading-relaxed">
                Our platform instantly parses your codebase repository. It structures all code logic, generates logical explanations, builds slide-ready scripts, and hosts interactive mock-viva practice sessions specifically designed around your technology choices.
              </p>
              
              <ul className="space-y-4">
                {[
                  "Deep repository structural analysis in minutes",
                  "Tailored viva simulator with feedback grading",
                  "Polished, ready-to-use presentation scripts",
                  "Detailed code walkthroughs of complex files"
                ].map((item, index) => (
                  <li key={index} className="flex items-center space-x-3 text-slate-300">
                    <CheckCircle className="h-5 w-5 text-emerald-400 flex-shrink-0" />
                    <span className="text-sm font-medium">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/20 to-cyan-500/20 rounded-3xl filter blur-2xl"></div>
              <div className="glass-panel p-8 rounded-3xl border border-white/10 relative z-10">
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-white/5 pb-4">
                    <span className="font-bold text-white text-sm">Evaluation Checklist</span>
                    <span className="text-indigo-400 text-xs font-medium">Ready</span>
                  </div>
                  {[
                    { label: "Understand Architecture", status: "Analyzed" },
                    { label: "Predict Examiner Questions", status: "Generated" },
                    { label: "Explain Code Syntax", status: "Indexed" },
                    { label: "Evaluate Grade Metric", status: "Scored" }
                  ].map((row, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-white/5 p-3.5 rounded-xl border border-white/5">
                      <span className="text-sm text-slate-300">{row.label}</span>
                      <span className="text-xs bg-indigo-500/20 border border-indigo-500/35 text-indigo-300 px-2 py-0.5 rounded font-medium">{row.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 border-t border-white/5 bg-slate-900/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Core Platform Features</h2>
            <p className="text-slate-400 max-w-xl mx-auto text-base">Everything you need to secure your A-grade and confidently answer any technical query.</p>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            {[
              {
                icon: HelpCircle,
                title: "Viva Practice Simulator",
                desc: "Simulate external examiner questions about databases, structures, and choices, with instant answer grading."
              },
              {
                icon: Code,
                title: "Code Explainer",
                desc: "Get readable breakdowns of complex routes, models, frontend logic, and utility functions in your project."
              },
              {
                icon: FileText,
                title: "Presentation Scripting",
                desc: "Slide-by-slide text drafts outlining the problem statement, database schema, design patterns, and highlights."
              },
              {
                icon: Trophy,
                title: "Defense Score Matrix",
                desc: "Understand how examiners evaluate your work with scores on architecture, UI, data design, and complexity."
              }
            ].map((f, i) => (
              <div key={i} className="glass-panel glass-panel-hover p-6 rounded-2xl">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-5">
                  <f.icon className="h-5 w-5 text-indigo-400" />
                </div>
                <h3 className="text-base font-bold text-white mb-2">{f.title}</h3>
                <p className="text-slate-400 text-xs leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">How It Works</h2>
            <p className="text-slate-400 max-w-xl mx-auto text-base">Get defense-ready in three simple steps.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-1/2 left-1/6 right-1/6 h-[2px] bg-indigo-500/10 -translate-y-1/2 z-0"></div>
            
            {[
              {
                step: "01",
                title: "Import Repository",
                desc: "Provide your GitHub repository link or connect to your profile. Select the project you want to examine."
              },
              {
                step: "02",
                title: "AI Analysis",
                desc: "Our engine indexes your project, maps file relations, maps databases, and identifies key features."
              },
              {
                step: "03",
                title: "Practice & Defend",
                desc: "Access your dashboard to read scripts, practice simulated viva, check your grades, and learn key files."
              }
            ].map((s, idx) => (
              <div key={idx} className="glass-panel p-8 rounded-2xl relative z-10 text-center flex flex-col items-center">
                <span className="text-gradient font-black text-4xl mb-4 block">{s.step}</span>
                <h3 className="text-lg font-bold text-white mb-3">{s.title}</h3>
                <p className="text-slate-400 text-xs leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Students Need This Section */}
      <section className="py-20 border-t border-white/5 bg-slate-900/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Why Students Need This</h2>
            <p className="text-slate-400 max-w-xl mx-auto text-base">Traditional presentation prep is outdated. Project Defense AI gives you the unfair advantage.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: "Save Prep Time",
                desc: "No more spending hours trying to write viva lists or summaries manually. AI does it in 2 minutes.",
                icon: Clock
              },
              {
                title: "Target Examiner Focus",
                desc: "Know exactly which sections of your project examiners are highly likely to test or ask questions on.",
                icon: BookOpen
              },
              {
                title: "Code Clarity",
                desc: "Even if you collaborated or did not write a specific backend module, you will understand how it functions.",
                icon: Code
              },
              {
                title: "Secure Higher Grades",
                desc: "Improve coding standards, structure arguments clearly, and confidently present to the review panel.",
                icon: Trophy
              }
            ].map((item, index) => (
              <div key={index} className="glass-panel p-6 rounded-2xl">
                <div className="w-10 h-10 rounded-lg bg-cyan-500/10 flex items-center justify-center mb-4">
                  <item.icon className="h-5 w-5 text-cyan-400" />
                </div>
                <h3 className="text-base font-bold text-white mb-2">{item.title}</h3>
                <p className="text-slate-400 text-xs leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-white/5 bg-slate-950/80 text-center text-slate-500 text-sm">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 Project Defense AI. Built for engineering excellence.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
