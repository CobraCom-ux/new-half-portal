import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Avatar } from '../common/Avatar';
import { Clock, ShieldAlert, LogOut } from 'lucide-react';
import { UserRole } from '../../types';

export const TopBar: React.FC = () => {
  const { user, logout, updateUserRole } = useAuth();
  const location = useLocation();
  const [time, setTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!user) return null;

  // Get current screen title
  const getScreenTitle = () => {
    switch (location.pathname) {
      case '/':
        return 'Dashboard Summary';
      case '/employees':
        return 'Employee Directory';
      case '/attendance':
        return 'Attendance Tracker';
      case '/payroll':
        return 'Payroll Management';
      case '/settings':
        return 'System Settings';
      default:
        return 'HR Portal';
    }
  };

  return (
    <header className="h-16 border-b border-slate-100 bg-white px-8 flex items-center justify-between shrink-0 font-sans z-10">
      {/* Dynamic Screen Title */}
      <div>
        <h2 className="text-xl font-semibold text-slate-800">{getScreenTitle()}</h2>
        <p className="text-xs text-slate-400 font-normal">Falco Connect HRMS Platform</p>
      </div>

      {/* Clock & User Controls */}
      <div className="flex items-center gap-6">
        {/* Dynamic Clock */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-slate-600 font-mono text-xs">
          <Clock className="h-4 w-4 text-slate-400" />
          <span>{time}</span>
        </div>

        {/* DEVELOPER PROTOTYPE UTILITY: Role Switcher */}
        <div className="flex items-center gap-1.5 bg-indigo-50/70 border border-indigo-100/50 p-1 rounded-lg">
          <div className="px-2 text-[10px] font-semibold text-indigo-700 tracking-wider flex items-center gap-1">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>TEST ROLE:</span>
          </div>
          <select
            value={user.role}
            onChange={(e) => updateUserRole(e.target.value as UserRole)}
            className="text-xs bg-white text-slate-700 font-medium py-1 px-1.5 border border-indigo-100 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-400 cursor-pointer"
          >
            <option value="admin">Admin</option>
            <option value="hr">HR Manager</option>
            <option value="employee">Employee</option>
          </select>
        </div>

        {/* User Badge */}
        <div className="flex items-center gap-3">
          <Avatar name={user.displayName} />
          <div className="hidden md:block text-left">
            <h4 className="text-sm font-medium text-slate-800 leading-none">{user.displayName}</h4>
            <p className="text-[11px] font-medium text-indigo-600 uppercase tracking-wide mt-0.5">{user.role}</p>
          </div>
        </div>
      </div>
    </header>
  );
};
