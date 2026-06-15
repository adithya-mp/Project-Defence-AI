import React from 'react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  PlusCircle, 
  MessageSquare, 
  FileText, 
  Code, 
  Award, 
  FileBarChart2,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';

const Sidebar = () => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const activeProjectId = id || localStorage.getItem('activeProjectId') || 'demo-project';
  const menuItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      description: 'Overview & metrics'
    },
    {
      name: 'Analyze New Project',
      path: '/analyze',
      icon: PlusCircle,
      description: 'Upload GitHub repository'
    },
    {
      name: 'Project Report',
      path: `/project/${activeProjectId}/report`,
      icon: FileBarChart2,
      description: 'Full evaluation review'
    },
    {
      name: 'Viva Practice',
      path: `/project/${activeProjectId}/viva`,
      icon: MessageSquare,
      description: 'AI-generated defense questions'
    },
    {
      name: 'Presentation Script',
      path: `/project/${activeProjectId}/script`,
      icon: FileText,
      description: 'Saves slideshow script'
    },
    {
      name: 'Code Explanation',
      path: `/project/${activeProjectId}/explanation`,
      icon: Code,
      description: 'Line-by-line breakdown'
    },
    {
      name: 'Project Score',
      path: `/project/${activeProjectId}/score`,
      icon: Award,
      description: 'Rubric grading breakdown'
    }
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <aside className="w-64 glass-panel border-r border-white/5 h-[calc(100vh-4rem)] flex flex-col justify-between overflow-y-auto">
      {/* Top Section / User Details */}
      <div>
        <div className="p-4 border-b border-white/5 bg-slate-900/40">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-cyan-500 flex items-center justify-center text-white font-bold text-lg shadow-[0_0_15px_rgba(99,102,241,0.3)]">
              {user?.name ? user.name[0].toUpperCase() : 'U'}
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white truncate max-w-[140px]">
                {user?.name || 'Loading user...'}
              </h4>
              <p className="text-xs text-slate-400 truncate max-w-[140px]">
                {user?.email || 'email@example.com'}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1">
          {menuItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => 
                `flex items-start space-x-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                  isActive 
                    ? 'bg-indigo-600/20 border-l-2 border-indigo-500 text-white shadow-[inset_0_0_10px_rgba(99,102,241,0.05)]' 
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className={`h-5 w-5 mt-0.5 flex-shrink-0 transition-colors ${
                    isActive ? 'text-indigo-400' : 'text-slate-400 group-hover:text-white'
                  }`} />
                  <div>
                    <span className="text-sm font-medium block">{item.name}</span>
                    <span className="text-[10px] text-slate-500 group-hover:text-slate-400 block transition-colors leading-none mt-0.5">
                      {item.description}
                    </span>
                  </div>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Section / Action */}
      <div className="p-3 border-t border-white/5 bg-slate-950/20">
        <button
          onClick={handleLogout}
          className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200"
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          <span className="text-sm font-medium">Log Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
