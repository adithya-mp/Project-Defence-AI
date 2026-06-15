import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import AnalyzeProjectPage from './pages/AnalyzeProjectPage';
import ProjectReportPage from './pages/ProjectReportPage';
import VivaPracticePage from './pages/VivaPracticePage';
import PresentationScriptPage from './pages/PresentationScriptPage';
import CodeExplanationPage from './pages/CodeExplanationPage';
import ProjectScorePage from './pages/ProjectScorePage';
import FeaturesPage from './pages/FeaturesPage';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/features" element={<FeaturesPage />} />

          {/* Protected Routes */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/analyze" 
            element={
              <ProtectedRoute>
                <AnalyzeProjectPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/project/:id/report" 
            element={
              <ProtectedRoute>
                <ProjectReportPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/project/:id/viva" 
            element={
              <ProtectedRoute>
                <VivaPracticePage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/project/:id/script" 
            element={
              <ProtectedRoute>
                <PresentationScriptPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/project/:id/explanation" 
            element={
              <ProtectedRoute>
                <CodeExplanationPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/project/:id/score" 
            element={
              <ProtectedRoute>
                <ProjectScorePage />
              </ProtectedRoute>
            } 
          />

          {/* Redirect all unmatched routes to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
