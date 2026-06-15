import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, LayoutDashboard, LogOut, Menu, X, Sun, Moon } from 'lucide-react';

const Navbar = () => {
  const { isAuthenticated, logout, user } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  const activeProjectId = localStorage.getItem('activeProjectId');
  const solutionPath = activeProjectId && activeProjectId !== 'null' && activeProjectId !== 'undefined'
    ? `/project/${activeProjectId}/report`
    : '/dashboard';

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="glass-panel sticky top-0 z-50 border-b border-white/5 backdrop-blur-md bg-slate-950/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2 group">
              <div className="bg-indigo-600 p-2 rounded-lg group-hover:bg-indigo-500 transition-colors shadow-[0_0_15px_rgba(99,102,241,0.5)]">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight group-hover:text-indigo-200 transition-colors">
                Project Defense <span className="text-gradient font-extrabold">AI</span>
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/analyze" className="text-slate-300 hover:text-white transition-colors text-sm font-medium">Problem</Link>
            <Link to={solutionPath} className="text-slate-300 hover:text-white transition-colors text-sm font-medium">Solution</Link>
            <Link to="/features" className="text-slate-300 hover:text-white transition-colors text-sm font-medium">Features</Link>
          </div>

          {/* Desktop Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            <button
              onClick={toggleTheme}
              className="p-2 text-slate-400 hover:text-white rounded-lg transition-colors border border-white/5 bg-slate-900/40 hover:bg-white/5"
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            >
              {theme === 'light' ? <Moon className="h-4 w-4 text-indigo-400" /> : <Sun className="h-4 w-4 text-amber-400" />}
            </button>
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="flex items-center space-x-2 text-slate-300 hover:text-white transition-colors text-sm font-medium px-3 py-2 rounded-lg hover:bg-white/5"
                >
                  <LayoutDashboard className="h-4 w-4 text-indigo-400" />
                  <span>Dashboard</span>
                </Link>
                <div className="h-4 w-[1px] bg-white/10"></div>
                <span className="text-sm text-slate-400 font-medium">
                  Hi, {user?.name || 'User'}
                </span>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 bg-red-950/40 border border-red-500/20 text-red-300 hover:bg-red-900/40 hover:text-white transition-all duration-300 text-sm font-medium px-4 py-2 rounded-lg shadow-sm"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-slate-300 hover:text-white transition-colors text-sm font-medium px-4 py-2"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm px-5 py-2.5 rounded-lg shadow-[0_4px_20px_rgba(99,102,241,0.3)] hover:shadow-[0_4px_25px_rgba(99,102,241,0.5)] transition-all duration-300 hover:-translate-y-0.5"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-slate-400 hover:text-white p-2 rounded-lg focus:outline-none"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden glass-panel border-t border-white/5 bg-slate-950/95 py-4 px-4 space-y-3">
          <Link
            to="/analyze"
            onClick={() => setIsOpen(false)}
            className="block text-slate-300 hover:text-white transition-colors text-base font-medium py-2"
          >
            Problem
          </Link>
          <Link
            to={solutionPath}
            onClick={() => setIsOpen(false)}
            className="block text-slate-300 hover:text-white transition-colors text-base font-medium py-2"
          >
            Solution
          </Link>
          <Link
            to="/features"
            onClick={() => setIsOpen(false)}
            className="block text-slate-300 hover:text-white transition-colors text-base font-medium py-2"
          >
            Features
          </Link>

          <div className="border-t border-white/10 my-3 pt-3">
            <div className="flex items-center justify-between px-2 py-2 mb-3 bg-white/5 rounded-xl border border-white/5">
              <span className="text-sm text-slate-300 font-medium">Display Theme</span>
              <button
                onClick={toggleTheme}
                className="flex items-center space-x-2 text-slate-300 hover:text-white transition-colors text-xs font-semibold px-3 py-1.5 rounded-lg border border-white/5 bg-slate-900"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Dark Mode</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    <span>Light Mode</span>
                  </>
                )}
              </button>
            </div>
            {isAuthenticated ? (
              <div className="space-y-3">
                <div className="text-sm text-slate-400 font-medium px-2">
                  Logged in as <span className="text-white font-semibold">{user?.name}</span>
                </div>
                <Link
                  to="/dashboard"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center space-x-2 text-indigo-400 hover:text-indigo-300 transition-colors text-base font-medium px-2 py-2"
                >
                  <LayoutDashboard className="h-5 w-5" />
                  <span>Dashboard</span>
                </Link>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    handleLogout();
                  }}
                  className="w-full flex items-center justify-center space-x-2 bg-red-950/40 border border-red-500/20 text-red-300 hover:bg-red-900/40 text-base font-medium py-2.5 rounded-lg"
                >
                  <LogOut className="h-5 w-5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col space-y-2">
                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="w-full text-center text-slate-300 hover:text-white font-medium py-2.5 rounded-lg"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setIsOpen(false)}
                  className="w-full text-center bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2.5 rounded-lg"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
