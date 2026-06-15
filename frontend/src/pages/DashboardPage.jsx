import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import ApiService from '../services/api';
import { useToast } from '../context/ToastContext';
import { 
  GitBranch, 
  HelpCircle, 
  FileText, 
  Award, 
  Plus, 
  FolderGit2, 
  ArrowRight,
  ExternalLink,
  Trash2,
  Loader2
} from 'lucide-react';

const DashboardPage = () => {
  const navigate = useNavigate();
  const showToast = useToast();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const data = await ApiService.get('/repo/projects');
        
        const formatted = data.map(p => ({
          id: p.id.toString(),
          name: p.project_name,
          repoUrl: p.repo_url,
          created: p.created_at.split('T')[0],
          vivaCount: p.viva_count || 0,
          scriptCount: p.script_count || 0,
          score: p.score ? Math.round((p.score / 50) * 100) : null,
          gradeLabel: p.grade_label || 'Not Scored',
          techStack: p.tech_stack ? p.tech_stack.split(',').filter(Boolean) : ['Generic']
        }));
        
        setProjects(formatted);
      } catch (err) {
        console.error("Failed to fetch backend projects, trying local storage", err);
        const savedProjects = localStorage.getItem('projects');
        if (savedProjects) {
          setProjects(JSON.parse(savedProjects));
        } else {
          // Check active project
          const activeProj = localStorage.getItem('activeProjectId');
          if (activeProj === 'demo-project') {
            const demo = [
              {
                id: 'demo-project',
                name: 'E-Commerce Microservices Platform',
                repoUrl: 'https://github.com/demo/ecommerce-microservices',
                created: '2026-06-12',
                vivaCount: 15,
                scriptCount: 4,
                score: 88,
                gradeLabel: 'Excellent',
                techStack: ['Java', 'Spring Boot', 'Docker', 'PostgreSQL', 'Redis']
              }
            ];
            setProjects(demo);
            localStorage.setItem('projects', JSON.stringify(demo));
          }
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const handleClear = () => {
    if (!window.confirm("Are you sure you want to clear all projects? This will remove all local data.")) {
      return;
    }
    localStorage.removeItem('projects');
    localStorage.removeItem('activeProjectId');
    setProjects([]);
    showToast("All projects cleared successfully", "info");
  };

  const handleDelete = async (projectId) => {
    if (!window.confirm("Are you sure you want to delete this repository? All generated analysis, viva questions, and scripts will be permanently deleted.")) {
      return;
    }
    
    try {
      if (projectId === 'demo-project') {
        const remaining = projects.filter(p => p.id !== 'demo-project');
        setProjects(remaining);
        localStorage.setItem('projects', JSON.stringify(remaining));
        if (localStorage.getItem('activeProjectId') === 'demo-project') {
          localStorage.removeItem('activeProjectId');
        }
        showToast("Demo project removed", "info");
        return;
      }
      
      await ApiService.delete(`/repo/projects/${projectId}`);
      
      // Update UI state
      setProjects(prev => prev.filter(p => p.id !== projectId));
      
      // If deleted project was the active one, clear it
      if (localStorage.getItem('activeProjectId') === projectId) {
        localStorage.removeItem('activeProjectId');
      }
      
      showToast("Repository deleted successfully", "success");
    } catch (err) {
      console.error("Failed to delete project", err);
      showToast("Failed to delete repository: " + (err.message || err), "error");
    }
  };

  const handleLoadDemo = () => {
    const demo = [
      {
        id: 'demo-project',
        name: 'E-Commerce Microservices Platform',
        repoUrl: 'https://github.com/demo/ecommerce-microservices',
        created: '2026-06-12',
        vivaCount: 15,
        scriptCount: 4,
        score: 88,
        gradeLabel: 'Excellent',
        techStack: ['Java', 'Spring Boot', 'Docker', 'PostgreSQL', 'Redis']
      }
    ];
    localStorage.setItem('projects', JSON.stringify(demo));
    localStorage.setItem('activeProjectId', 'demo-project');
    setProjects(demo);
  };


  // Compute stats
  const totalProjects = projects.length;
  const totalViva = projects.reduce((acc, curr) => acc + (curr.vivaCount || 0), 0);
  const totalScripts = projects.reduce((acc, curr) => acc + (curr.scriptCount || 0), 0);
  const scoredProjects = projects.filter(p => p.score !== null && p.score !== undefined);
  const averageScore = scoredProjects.length > 0 
    ? Math.round(scoredProjects.reduce((acc, curr) => acc + curr.score, 0) / scoredProjects.length) 
    : 0;

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <Sidebar />

        {/* Main Content Area */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                Project Dashboard
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Monitor and prepare your repository defenses.
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              {projects.length > 0 && (
                <button
                  onClick={handleClear}
                  className="flex items-center space-x-2 bg-red-950/20 border border-red-500/20 hover:bg-red-900/20 hover:border-red-500/40 text-red-300 font-medium text-sm px-4 py-2.5 rounded-xl transition-all"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Clear Projects</span>
                </button>
              )}
              
              <Link
                to="/analyze"
                className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-[0_4px_15px_rgba(99,102,241,0.3)] transition-all hover:-translate-y-0.5"
              >
                <Plus className="h-4 w-4" />
                <span>Analyze New Project</span>
              </Link>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
            {[
              {
                title: "Total Projects",
                value: totalProjects,
                icon: FolderGit2,
                color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20"
              },
              {
                title: "Viva Questions",
                value: totalViva,
                icon: HelpCircle,
                color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20"
              },
              {
                title: "Presentation Scripts",
                value: totalScripts,
                icon: FileText,
                color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
              },
              {
                title: "Project Score",
                value: totalProjects > 0 ? `${averageScore}%` : "N/A",
                icon: Award,
                color: "text-amber-400 bg-amber-500/10 border-amber-500/20"
              }
            ].map((stat, idx) => (
              <div key={idx} className="glass-panel p-5 rounded-2xl border border-white/5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{stat.title}</p>
                  <p className="text-2xl md:text-3xl font-extrabold text-white mt-1.5">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-xl border ${stat.color.split(' ').slice(1).join(' ')}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color.split(' ')[0]}`} />
                </div>
              </div>
            ))}
          </div>

          {/* Project List / Empty State / Loading */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-10 h-10 border-4 border-indigo-500 border-t-transparent text-indigo-500 rounded-full animate-spin" />
              <p className="mt-4 text-slate-400 text-sm animate-pulse font-medium">Loading repositories...</p>
            </div>
          ) : projects.length === 0 ? (
            <div className="glass-panel py-16 px-4 rounded-3xl border border-white/5 text-center max-w-3xl mx-auto mt-8 flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-6 border border-indigo-500/20">
                <FolderGit2 className="h-8 w-8 text-indigo-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">No Projects Analyzed Yet</h3>
              <p className="text-slate-400 text-sm max-w-md mx-auto mb-8 leading-relaxed">
                Connect your repository to unlock structured viva questions, full code line explanations, grading scores, and presentation notes.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <Link
                  to="/analyze"
                  className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition-all"
                >
                  <Plus className="h-4 w-4" />
                  <span>Analyze Your First Project</span>
                </Link>
                <button
                  onClick={handleLoadDemo}
                  className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-slate-900 border border-white/10 hover:border-indigo-500/35 hover:bg-slate-800 text-slate-300 font-medium px-6 py-3 rounded-xl transition-all"
                >
                  <span>Load Demo Project</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-2xl border border-white/5 overflow-hidden">
              <div className="p-5 border-b border-white/5 bg-slate-900/40 flex justify-between items-center">
                <h3 className="font-bold text-white text-base">Your Active Repositories</h3>
                <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2.5 py-0.5 rounded-full font-medium">
                  {projects.length} repository analyzed
                </span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/5 text-xs text-slate-400 font-semibold uppercase bg-slate-900/10">
                      <th className="py-4 px-6">Project Name</th>
                      <th className="py-4 px-6">Tech Stack</th>
                      <th className="py-4 px-6">Metrics Generated</th>
                      <th className="py-4 px-6">Project Grade</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {projects.map((proj) => (
                      <tr key={proj.id} className="hover:bg-white/5 transition-colors group">
                        <td className="py-5 px-6">
                          <div className="font-semibold text-white group-hover:text-indigo-300 transition-colors">{proj.name}</div>
                          <div className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                            <GitBranch className="h-3 w-3 flex-shrink-0" />
                            <a href={proj.repoUrl} target="_blank" rel="noreferrer" className="hover:underline flex items-center gap-0.5">
                              <span>{proj.repoUrl.replace('https://github.com/', '')}</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          </div>
                        </td>
                        <td className="py-5 px-6">
                          <div className="flex flex-wrap gap-1.5 max-w-[220px]">
                            {proj.techStack ? (
                              proj.techStack.map((tech, tIdx) => (
                                <span key={tIdx} className="bg-slate-900 border border-white/10 px-2 py-0.5 rounded-lg text-[10px] text-slate-350 font-medium whitespace-nowrap">
                                  {tech}
                                </span>
                              ))
                            ) : (
                              <span className="bg-slate-900 border border-white/10 px-2 py-0.5 rounded-lg text-[10px] text-slate-350 font-medium">
                                {proj.lang || 'Generic'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-5 px-6">
                          <div className="text-xs space-y-1">
                            <div className="text-slate-300"><span className="text-cyan-400 font-bold">{proj.vivaCount}</span> Viva Questions</div>
                            <div className="text-slate-300"><span className="text-emerald-400 font-bold">{proj.scriptCount}</span> Slides Drafted</div>
                          </div>
                        </td>
                        <td className="py-5 px-6">
                          {proj.score !== null && proj.score !== undefined ? (
                            <div className="flex items-center space-x-2">
                              <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm ${
                                proj.score >= 90 ? 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-400' :
                                proj.score >= 70 ? 'bg-amber-500/10 border border-amber-500/25 text-amber-400' :
                                proj.score >= 50 ? 'bg-sky-500/10 border border-sky-500/25 text-sky-400' :
                                'bg-red-500/10 border border-red-500/25 text-red-400'
                              }`}>
                                {proj.score}%
                              </div>
                              <span className="text-xs text-slate-400 font-medium">{proj.gradeLabel}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500 italic">Not Evaluated</span>
                          )}
                        </td>
                        <td className="py-5 px-6 text-right">
                          <div className="flex items-center justify-end space-x-2.5">
                            <button
                              onClick={() => {
                                localStorage.setItem('activeProjectId', proj.id);
                                navigate(`/project/${proj.id}/report`);
                              }}
                              className="inline-flex items-center space-x-1.5 bg-indigo-500/10 hover:bg-indigo-600 text-indigo-300 hover:text-white px-4 py-2 rounded-xl text-xs font-semibold border border-indigo-500/20 transition-all"
                            >
                              <span>Open Reports</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(proj.id)}
                              className="inline-flex items-center justify-center p-2 rounded-xl text-red-400 hover:text-white bg-slate-900 hover:bg-red-950/40 border border-white/5 hover:border-red-500/20 transition-all cursor-pointer"
                              title="Delete Repository"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default DashboardPage;
