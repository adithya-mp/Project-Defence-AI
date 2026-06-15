import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ApiService from '../services/api';
import { Shield, GitBranch, Cpu, Loader2, CheckCircle2, ArrowRight } from 'lucide-react';

const GithubIcon = (props) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    stroke="currentColor"
    strokeWidth="2"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={props.className}
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const AnalyzeProjectPage = () => {
  const navigate = useNavigate();
  
  const [repoUrl, setRepoUrl] = useState('');
  const [projectName, setProjectName] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState('');

  const steps = [
    "Contacting GitHub REST API...",
    "Cloning repository metadata...",
    "Retrieving recursive file trees...",
    "Detecting technology stack configurations...",
    "Evaluating files importance score...",
    "Saving details to secure database..."
  ];

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');

    if (!repoUrl) {
      setError('Please provide a GitHub repository URL');
      return;
    }

    if (!projectName) {
      setError('Please provide a Project Display Name');
      return;
    }

    setIsAnalyzing(true);
    setCurrentStep(0);

    // Simulate progress list updates visually
    const progressInterval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < steps.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 700);

    try {
      // API call to analyze repository
      const response = await ApiService.post('/repo/analyze', {
        repo_url: repoUrl,
        project_name: projectName
      });

      clearInterval(progressInterval);
      setCurrentStep(steps.length); // All steps completed

      // Save as active project id and redirect to report
      localStorage.setItem('activeProjectId', response.id);
      
      // Update local storage projects list so Dashboard is also synced
      const savedProjects = localStorage.getItem('projects');
      const projectsList = savedProjects ? JSON.parse(savedProjects) : [];
      
      // Remove any existing copy of the project to avoid duplicates
      const filteredList = projectsList.filter(p => p.id !== response.id);
      
      filteredList.push({
        id: response.id.toString(),
        name: response.project_name,
        repoUrl: response.repo_url,
        created: response.created_at.split('T')[0],
        vivaCount: 15, // Mock initial numbers for scripts
        scriptCount: 5,
        score: 85,
        lang: response.tech_stack.split(',')[0] || 'Generic'
      });
      localStorage.setItem('projects', JSON.stringify(filteredList));

      setTimeout(() => {
        setIsAnalyzing(false);
        navigate(`/project/${response.id}/report`);
      }, 500);

    } catch (err) {
      clearInterval(progressInterval);
      setIsAnalyzing(false);
      console.error(err);
      setError(err.message || 'An error occurred while parsing the repository. Please verify the URL.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <Sidebar />

        {/* Content Area */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          <div className="max-w-3xl mx-auto">
            
            {/* Page Title */}
            <div className="mb-8">
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                Analyze New Project
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Parse a public GitHub repository structure to generate your defense materials.
              </p>
            </div>

            {!isAnalyzing ? (
              <div className="glass-panel p-6 sm:p-8 rounded-2xl border border-white/5 shadow-xl relative overflow-hidden">
                <div className="absolute -top-12 -right-12 w-24 h-24 bg-indigo-600/10 rounded-full blur-xl pointer-events-none"></div>

                <form onSubmit={handleAnalyze} className="space-y-6">
                  {error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-300 p-4 rounded-xl text-sm leading-relaxed">
                      {error}
                    </div>
                  )}

                  <div>
                    <label htmlFor="repo-url" className="block text-sm font-semibold text-slate-300">
                      GitHub Repository URL
                    </label>
                    <div className="mt-2 relative rounded-md shadow-sm">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                        <GithubIcon className="h-5 w-5 text-slate-500" />
                      </div>
                      <input
                        type="text"
                        id="repo-url"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                        placeholder="https://github.com/username/repository-name"
                        className="bg-slate-900/60 block w-full pl-11 pr-4 py-3 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm transition-all"
                        required
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 mt-1 block pl-1">
                      Supports: `https://github.com/owner/repo`, `owner/repo`, or `git@github.com:owner/repo.git` formats
                    </span>
                  </div>

                  <div>
                    <label htmlFor="proj-name" className="block text-sm font-semibold text-slate-300">
                      Project Display Name
                    </label>
                    <input
                      type="text"
                      id="proj-name"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder="E.g., Final Year Portal"
                      className="bg-slate-900/60 block w-full px-4 py-3 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm mt-2 transition-all"
                      required
                    />
                  </div>

                  <div className="border-t border-white/5 pt-6 flex justify-end">
                    <button
                      type="submit"
                      className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-6 rounded-xl shadow-[0_4px_15px_rgba(99,102,241,0.3)] transition-all hover:-translate-y-0.5"
                    >
                      <span>Analyze Repository</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="glass-panel p-8 rounded-2xl border border-white/5 shadow-xl text-center flex flex-col items-center py-12">
                <div className="w-16 h-16 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-2xl flex items-center justify-center mb-6 animate-pulse">
                  <Cpu className="h-8 w-8 text-indigo-400" />
                </div>
                
                <h3 className="text-xl font-bold text-white mb-2">Analyzing Repository Structure</h3>
                <p className="text-slate-400 text-sm max-w-sm mb-8 leading-relaxed">
                  Please hold on while we fetch file nodes and catalog tech stack blueprints.
                </p>

                {/* Progress Indicators */}
                <div className="w-full max-w-md bg-slate-900/60 rounded-xl border border-white/5 p-4 text-left space-y-3">
                  {steps.map((step, idx) => {
                    const isDone = idx < currentStep;
                    const isCurrent = idx === currentStep;
                    
                    return (
                      <div key={idx} className="flex items-center space-x-3 text-xs font-medium">
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                        ) : isCurrent ? (
                          <Loader2 className="h-4 w-4 text-indigo-400 flex-shrink-0 animate-spin" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border border-white/10 flex-shrink-0"></div>
                        )}
                        <span className={isDone ? "text-slate-400 line-through" : isCurrent ? "text-white font-bold" : "text-slate-500"}>
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AnalyzeProjectPage;
