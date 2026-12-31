import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import HomePage from './pages/HomePage.jsx';
import TryBriefReadyPage from './pages/TryBriefReadyPage.jsx';
import { CustomerLoginPage, DeveloperLoginPage, RegisterPage } from './pages/AuthPages.jsx';
import CustomerDashboard from './pages/CustomerDashboard.jsx';
import DeveloperDashboard from './pages/DeveloperDashboard.jsx';
import ProjectWorkspacePage from './pages/ProjectWorkspacePage.jsx';

function RequireAuth({ children, role }) {
  const { user, checking } = useAuth();
  if (checking) {
    return (
      <div className="py-20 text-center font-mono text-sm text-ink-muted">
        Checking session…
      </div>
    );
  }
  if (!user) {
    return <Navigate to={role === 'developer' ? '/developer-login' : '/login'} replace />;
  }
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'developer' ? '/developer' : '/dashboard'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-paper text-ink">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/try" element={<TryBriefReadyPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<CustomerLoginPage />} />
              <Route path="/developer-login" element={<DeveloperLoginPage />} />
              <Route
                path="/dashboard"
                element={
                  <RequireAuth role="customer">
                    <CustomerDashboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/developer"
                element={
                  <RequireAuth role="developer">
                    <DeveloperDashboard />
                  </RequireAuth>
                }
              />
              <Route
                path="/projects/:id"
                element={
                  <RequireAuth>
                    <ProjectWorkspacePage />
                  </RequireAuth>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
