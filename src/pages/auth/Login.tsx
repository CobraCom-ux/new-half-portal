import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/common/Button';
import { Building2, ShieldCheck, Mail, Lock, AlertCircle } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Invalid credentials or connection issue.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('demo12345');
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-12 relative overflow-hidden font-sans">
      {/* Visual background accents */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-8">
        {/* Header Branding */}
        <div className="flex flex-col items-center text-center">
          <div className="bg-indigo-600 text-white p-3.5 rounded-2xl shadow-xl flex items-center justify-center mb-4 ring-8 ring-indigo-900/40">
            <Building2 className="h-7 w-7" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Workforce Sales CRM</h2>
          <p className="text-sm text-slate-400 mt-1.5 font-medium">Unified CRM, Outbound Dialer & HRMS Workspace</p>
        </div>

        {/* Card Form */}
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl shadow-2xl p-8 backdrop-blur-md">
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email field */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Workspace Email</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <Mail className="h-4.5 w-4.5" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@workforcesales.com"
                  className="block w-full pl-11 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-200"
                />
              </div>
            </div>

            {/* Password field */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <Lock className="h-4.5 w-4.5" />
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-11 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all duration-200"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3 rounded-xl mt-2 cursor-pointer font-semibold shadow-lg shadow-indigo-600/20"
              isLoading={loading}
            >
              Sign In to CRM Portal
            </Button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="mt-8 pt-6 border-t border-slate-800/80">
            <h4 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-3.5 flex items-center gap-1.5 justify-center">
              <ShieldCheck className="h-4 w-4 text-indigo-400" />
              <span>Standard Workforce Roles (Single-Click)</span>
            </h4>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('admin@falco.com')}
                className="px-2.5 py-2 rounded-lg bg-indigo-500/5 border border-indigo-500/10 hover:bg-indigo-500/10 text-[11px] font-semibold text-indigo-400 transition-all text-center cursor-pointer"
                title="Super Admin / CEO"
              >
                CEO / Admin
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('hr@falco.com')}
                className="px-2.5 py-2 rounded-lg bg-emerald-500/5 border border-emerald-500/10 hover:bg-emerald-500/10 text-[11px] font-semibold text-emerald-400 transition-all text-center cursor-pointer"
                title="HR Manager"
              >
                HR Admin
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('ali@falco.com')}
                className="px-2.5 py-2 rounded-lg bg-amber-500/5 border border-amber-500/10 hover:bg-amber-500/10 text-[11px] font-semibold text-amber-400 transition-all text-center cursor-pointer"
                title="Outbound Sales Representative"
              >
                Sales Agent
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
