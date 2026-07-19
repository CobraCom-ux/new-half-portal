import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getAuditLogs, AuditLog } from '../../services/logService';
import { canViewLogs } from '../../utils/permissions';
import { Navigate } from 'react-router-dom';
import { 
  History, 
  Search, 
  Filter, 
  Clock, 
  User, 
  ShieldAlert, 
  Calendar,
  Layers,
  FileSpreadsheet
} from 'lucide-react';

export const AuditLogs: React.FC = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  const loadLogs = async () => {
    try {
      setLoading(true);
      const data = await getAuditLogs();
      setLogs(data);
    } catch (e) {
      console.error('Failed to load audit logs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && canViewLogs(user.role)) {
      loadLogs();
    }
  }, [user]);

  // If user doesn't have privilege, bounce them back to dashboard
  if (!user || !canViewLogs(user.role)) {
    return <Navigate to="/" replace />;
  }

  const getActionBadgeColor = (actionType: string) => {
    switch (actionType) {
      case 'CREATE_EMPLOYEE':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'UPDATE_EMPLOYEE':
        return 'bg-indigo-50 text-indigo-700 border-indigo-100';
      case 'DELETE_EMPLOYEE':
        return 'bg-rose-50 text-rose-700 border-rose-100';
      case 'ACTIVATE_ACCOUNT':
        return 'bg-teal-50 text-teal-700 border-teal-100';
      case 'DEACTIVATE_ACCOUNT':
        return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'MANUAL_ATTENDANCE':
        return 'bg-sky-50 text-sky-700 border-sky-100';
      case 'SUBMIT_INTERVIEW':
        return 'bg-violet-50 text-violet-700 border-violet-100';
      case 'ASSIGN_INTERVIEW':
        return 'bg-teal-50 text-teal-700 border-teal-100';
      case 'FORWARD_INTERVIEW':
        return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'DECIDE_INTERVIEW':
        return 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100';
      case 'UPDATE_INTERVIEW':
        return 'bg-cyan-50 text-cyan-700 border-cyan-100';
      case 'DELETE_INTERVIEW':
        return 'bg-red-50 text-red-700 border-red-100';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-150';
    }
  };

  const formatActionName = (actionType: string) => {
    return actionType.replace(/_/g, ' ');
  };

  const filteredLogs = logs.filter(log => {
    const actorName = log.actorName.toLowerCase();
    const targetName = log.targetName.toLowerCase();
    const details = log.details.toLowerCase();
    const actionType = log.actionType.toLowerCase();
    const searchTerm = search.toLowerCase();

    const matchesSearch = 
      actorName.includes(searchTerm) || 
      targetName.includes(searchTerm) || 
      details.includes(searchTerm) || 
      actionType.includes(searchTerm);

    const matchesAction = actionFilter === 'All' || log.actionType === actionFilter;
    
    let matchesDate = true;
    if (dateFilter) {
      // YYYY-MM-DD compare with timestamp
      matchesDate = log.timestamp.startsWith(dateFilter);
    }

    return matchesSearch && matchesAction && matchesDate;
  });

  const uniqueActionTypes = [
    'All', 
    'CREATE_EMPLOYEE', 
    'UPDATE_EMPLOYEE', 
    'DELETE_EMPLOYEE', 
    'ACTIVATE_ACCOUNT', 
    'DEACTIVATE_ACCOUNT', 
    'MANUAL_ATTENDANCE',
    'SUBMIT_INTERVIEW',
    'ASSIGN_INTERVIEW',
    'FORWARD_INTERVIEW',
    'DECIDE_INTERVIEW',
    'UPDATE_INTERVIEW',
    'DELETE_INTERVIEW'
  ];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <History className="h-6 w-6 text-indigo-600" />
          <span>System Audit Logs</span>
        </h1>
        <p className="text-sm text-slate-500">
          A secure, immutable audit trail of actions, record edits, and status overrides (authorized for CEO and Super Admin view only).
        </p>
      </div>

      {/* Filters and Search Panel */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col md:flex-row gap-4 items-center">
        {/* Search */}
        <div className="relative w-full md:flex-1">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by actor, target employee or change details..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Date Filter */}
        <div className="w-full md:w-44 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          />
        </div>

        {/* Action Type Filter */}
        <div className="w-full md:w-48 flex items-center gap-2">
          <Layers className="h-4 w-4 text-slate-400 shrink-0" />
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          >
            {uniqueActionTypes.map((action) => (
              <option key={action} value={action}>
                {action === 'All' ? 'All Actions' : formatActionName(action)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-3.5">Timestamp</th>
                <th className="px-6 py-3.5">Action Actor</th>
                <th className="px-6 py-3.5">Action Type</th>
                <th className="px-6 py-3.5">Target Affected</th>
                <th className="px-6 py-3.5">Details Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/30 transition-all">
                  {/* Timestamp */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-slate-700 font-mono">
                          {new Date(log.timestamp).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {new Date(log.timestamp).toLocaleTimeString(undefined, {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Actor */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center font-bold text-[9px] uppercase">
                        {log.actorName[0]}
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-slate-800">{log.actorName}</h5>
                        <p className="text-[9px] text-indigo-500 font-semibold tracking-wider uppercase">{log.actorRole.replace(/_/g, ' ')}</p>
                      </div>
                    </div>
                  </td>

                  {/* Action Type */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${getActionBadgeColor(log.actionType)}`}>
                      {formatActionName(log.actionType)}
                    </span>
                  </td>

                  {/* Target */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="text-xs font-medium text-slate-700">{log.targetName || 'System'}</span>
                    </div>
                  </td>

                  {/* Description Details */}
                  <td className="px-6 py-4">
                    <p className="text-xs text-slate-600 font-medium leading-relaxed max-w-md">
                      {log.details}
                    </p>
                  </td>
                </tr>
              ))}

              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center p-12 text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <ShieldAlert className="h-8 w-8 text-slate-300" />
                      <p className="text-sm font-semibold">No system logs found</p>
                      <p className="text-xs text-slate-400 max-w-xs">No entries match the active filters or system logs are empty.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
