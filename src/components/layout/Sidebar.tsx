import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { hasPermission } from '../../utils/permissions';
import { 
  LayoutDashboard, 
  Users, 
  CalendarRange, 
  CreditCard, 
  Settings, 
  LogOut,
  Building2,
  ShieldCheck,
  History,
  Briefcase,
  Mail,
  Target,
  PhoneCall,
  Megaphone
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (!user) return null;

  const navItems = [
    {
      name: 'Dashboard',
      path: '/',
      icon: LayoutDashboard,
      visible: true
    },
    {
      name: 'Leads Pipeline',
      path: '/leads',
      icon: Target,
      visible: true
    },
    {
      name: 'Outbound Dialer',
      path: '/outbound-dialer',
      icon: PhoneCall,
      visible: true
    },
    {
      name: 'Sales Campaigns',
      path: '/campaigns',
      icon: Megaphone,
      visible: true
    },
    {
      name: 'Employees',
      path: '/employees',
      icon: Users,
      visible: hasPermission(user.role, 'MANAGE_EMPLOYEES')
    },
    {
      name: 'Interviews',
      path: '/interviews',
      icon: Briefcase,
      visible: hasPermission(user.role, 'VIEW_INTERVIEWS')
    },
    {
      name: 'Attendance',
      path: '/attendance',
      icon: CalendarRange,
      visible: true // Employees can see their own attendance, admin/hr can see all
    },
    {
      name: 'Payroll',
      path: '/payroll',
      icon: CreditCard,
      visible: true // Employees can see their own slips, admin/hr can calculate
    },
    {
      name: 'Email Hosting',
      path: '/email-hosting',
      icon: Mail,
      visible: true
    },
    {
      name: 'Audit Logs',
      path: '/audit-logs',
      icon: History,
      visible: user.role === 'super_admin' || user.role === 'ceo'
    },
    {
      name: 'Settings',
      path: '/settings',
      icon: Settings,
      visible: hasPermission(user.role, 'MANAGE_SETTINGS')
    }
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col h-screen shrink-0 font-sans">
      {/* Brand Logo */}
      <div className="h-16 flex items-center px-6 gap-3 border-b border-slate-800">
        <div className="bg-indigo-600 text-white p-2 rounded-lg flex items-center justify-center">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xs font-bold text-white tracking-wider uppercase">Workforce Sales</h1>
          <p className="text-[9px] text-indigo-400 font-bold tracking-wide uppercase">CRM & HRMS PORTAL</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          if (!item.visible) return null;
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group relative ${
                isActive 
                  ? 'bg-indigo-600/10 text-white' 
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-indigo-500 rounded-r-md" />
              )}
              <Icon className={`h-5 w-5 shrink-0 transition-colors ${
                isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'
              }`} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Current User Role Banner */}
      <div className="mx-4 my-2 p-3 bg-slate-800/40 rounded-lg border border-slate-800 flex items-center gap-2.5">
        <div className="bg-indigo-500/10 text-indigo-400 p-1.5 rounded-md">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div className="truncate">
          <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Logged as</p>
          <p className="text-xs font-medium text-slate-200 capitalize truncate">{user.role === 'hr' ? 'HR Manager' : user.role}</p>
        </div>
      </div>

      {/* Logout Button */}
      <div className="p-4 border-t border-slate-800">
        <button
          onClick={logout}
          className="flex items-center justify-between w-full px-4 py-3 text-sm font-medium text-slate-400 hover:text-white hover:bg-rose-600/10 hover:border-rose-500/20 rounded-lg border border-transparent transition-all duration-200 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <LogOut className="h-5 w-5 text-slate-500 group-hover:text-slate-300" />
            <span>Sign Out</span>
          </div>
        </button>
      </div>
    </aside>
  );
};
