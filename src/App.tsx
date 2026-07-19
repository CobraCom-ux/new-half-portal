import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import { Login } from './pages/auth/Login';
import { Dashboard } from './pages/dashboard/Dashboard';
import { Employees } from './pages/employees/Employees';
import { Interviews } from './pages/interviews/Interviews';
import { Attendance } from './pages/attendance/Attendance';
import { Payroll } from './pages/payroll/Payroll';
import { EmailHosting } from './pages/email/EmailHosting';
import { AuditLogs } from './pages/logs/AuditLogs';
import { Settings } from './pages/settings/Settings';
import { LeadsPipeline } from './pages/crm/LeadsPipeline';
import { OutboundDialer } from './pages/crm/OutboundDialer';
import { Campaigns } from './pages/crm/Campaigns';
import { Layout } from './components/layout/Layout';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-3 border-indigo-200 border-t-indigo-600" />
          <p className="text-sm font-semibold text-slate-500 animate-pulse">Establishing Session...</p>
        </div>
      </div>
    );
  }

  // Not authenticated? Load Webmail/Admin Gateway Login screen
  if (!user) {
    return <Login />;
  }

  // Return full CRM Workspace layout with modern sidebars and routed views
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/leads" element={<LeadsPipeline />} />
        <Route path="/outbound-dialer" element={<OutboundDialer />} />
        <Route path="/campaigns" element={<Campaigns />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/interviews" element={<Interviews />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/payroll" element={<Payroll />} />
        <Route path="/email-hosting" element={<EmailHosting />} />
        <Route path="/audit-logs" element={<AuditLogs />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Layout>
  );
};

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}
