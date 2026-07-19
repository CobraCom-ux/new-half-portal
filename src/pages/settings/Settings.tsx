import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/common/Button';
import { isFirebaseEnabled } from '../../firebase/config';
import { hasPermission } from '../../utils/permissions';
import { 
  Settings as SettingsIcon, 
  User, 
  Building2, 
  Database, 
  CheckCircle2, 
  AlertTriangle,
  Code,
  Save,
  Check
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { user, updateUserProfile } = useAuth();
  const [copied, setCopied] = useState(false);

  // Form states
  const [profileForm, setProfileForm] = useState({
    name: user?.displayName || '',
    email: user?.email || '',
  });

  const [orgForm, setOrgForm] = useState({
    companyName: 'Falco Connect Pvt Ltd',
    supportEmail: 'support@falco.com',
    currency: 'USD',
    workingHoursStart: '09:00 AM',
    workingHoursEnd: '05:00 PM',
  });

  const [profileSuccess, setProfileSuccess] = useState(false);
  const [orgSuccess, setOrgSuccess] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    const cached = localStorage.getItem('falco_org_settings');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setOrgForm((prev) => ({
          ...prev,
          ...parsed,
        }));
      } catch (e) {
        console.error('Error parsing org settings from storage:', e);
      }
    }
  }, []);

  // Update profile input when auth user changes (e.g. after login)
  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.displayName || '',
        email: user.email || '',
      });
    }
  }, [user]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateUserProfile(profileForm.name);
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (e) {
      console.error('Failed to update profile name:', e);
    }
  };

  const handleOrgSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('falco_org_settings', JSON.stringify(orgForm));
    setOrgSuccess(true);
    setTimeout(() => setOrgSuccess(false), 3000);
  };

  const envTemplate = `# Firebase Credentials Setup for VS Code
VITE_FIREBASE_API_KEY="YOUR_API_KEY"
VITE_FIREBASE_AUTH_DOMAIN="YOUR_PROJECT_ID.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="YOUR_PROJECT_ID"
VITE_FIREBASE_STORAGE_BUCKET="YOUR_PROJECT_ID.appspot.com"
VITE_FIREBASE_MESSAGING_SENDER_ID="YOUR_SENDER_ID"
VITE_FIREBASE_APP_ID="YOUR_APP_ID"`;

  const copyEnv = () => {
    navigator.clipboard.writeText(envTemplate);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Configuration</h1>
        <p className="text-sm text-slate-500">Manage user profiles, business operational rules, and platform configuration secrets.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Forms */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section 1: User Profile */}
          <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-xs">
            <h3 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <User className="h-4.5 w-4.5 text-indigo-500" />
              <span>User Profile Details</span>
            </h3>

            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Your Full Name</label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Registered Email</label>
                  <input
                    type="email"
                    disabled
                    value={profileForm.email}
                    className="w-full px-3 py-2 bg-slate-100 border border-slate-200 text-slate-400 rounded-lg text-sm cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                {profileSuccess && (
                  <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                    <span>Profile updated locally!</span>
                  </span>
                )}
                <div className="flex-1" />
                <Button type="submit" variant="primary" className="rounded-xl flex items-center gap-1.5 cursor-pointer">
                  <Save className="h-4 w-4" />
                  <span>Update Profile</span>
                </Button>
              </div>
            </form>
          </div>

          {/* Section 2: Organization Settings (Only Admin) */}
          {user && hasPermission(user.role, 'MANAGE_SETTINGS') && (
            <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-xs">
              <h3 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <Building2 className="h-4.5 w-4.5 text-indigo-500" />
                <span>Operational Business Rules</span>
              </h3>

              <form onSubmit={handleOrgSave} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Company Name */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Company Name</label>
                    <input
                      type="text"
                      value={orgForm.companyName}
                      onChange={(e) => setOrgForm({ ...orgForm, companyName: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Support email */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Support & HR Contact Email</label>
                    <input
                      type="email"
                      value={orgForm.supportEmail}
                      onChange={(e) => setOrgForm({ ...orgForm, supportEmail: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Currency */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Operational Currency</label>
                    <select
                      value={orgForm.currency}
                      onChange={(e) => setOrgForm({ ...orgForm, currency: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="PKR">PKR (Rs)</option>
                    </select>
                  </div>

                  {/* Shift limits */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Daily Clock-In Start</label>
                    <input
                      type="text"
                      value={orgForm.workingHoursStart}
                      onChange={(e) => setOrgForm({ ...orgForm, workingHoursStart: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Daily Clock-Out End</label>
                    <input
                      type="text"
                      value={orgForm.workingHoursEnd}
                      onChange={(e) => setOrgForm({ ...orgForm, workingHoursEnd: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  {orgSuccess && (
                    <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="h-4.5 w-4.5" />
                      <span>Business configurations applied!</span>
                    </span>
                  )}
                  <div className="flex-1" />
                  <Button type="submit" variant="primary" className="rounded-xl flex items-center gap-1.5 cursor-pointer">
                    <Save className="h-4 w-4" />
                    <span>Save Rules</span>
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Right Side: Databases and ENV Secrets */}
        <div className="space-y-6">
          {/* DB Indicator */}
          <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-xs flex flex-col items-center text-center">
            <div className="bg-indigo-50 text-indigo-600 p-3 rounded-xl mb-3">
              <Database className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">Connection Status</h3>
            
            {isFirebaseEnabled ? (
              <div className="mt-4 flex flex-col items-center">
                <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-bold rounded-full uppercase tracking-wider">
                  Firebase Active
                </span>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  The application is actively reading and writing to Firestore and Firebase Authentication.
                </p>
              </div>
            ) : (
              <div className="mt-4 flex flex-col items-center">
                <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-100 text-[10px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Preview Engine Active</span>
                </span>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  Vanguard state is in local fallback mode. Set your Firestore parameters in `.env` to connect online.
                </p>
              </div>
            )}
          </div>

          {/* Copyable VS Code ENV config helper */}
          <div className="bg-slate-900 text-slate-300 p-5 rounded-xl border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code className="h-4.5 w-4.5 text-indigo-400" />
                <span className="text-xs font-semibold text-white uppercase tracking-wider">VS Code .env Template</span>
              </div>
              <button
                onClick={copyEnv}
                className="text-[10px] font-bold text-indigo-400 hover:text-white transition cursor-pointer flex items-center gap-1 bg-slate-800 px-2 py-1 rounded"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : null}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="text-[10px] font-mono bg-slate-950 p-3 rounded-lg overflow-x-auto text-indigo-300">
              {envTemplate}
            </pre>
            <p className="text-[10px] text-slate-500 leading-relaxed">
              Copy this configuration block, paste it into your workspace’s `.env` or `.env.local` file inside VS Code, and swap the values to use your actual Firebase cloud console parameters.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
