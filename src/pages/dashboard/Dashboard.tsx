import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getAllEmployees } from '../../services/employeeService';
import { getAllAttendance, checkIn, checkOut } from '../../services/attendanceService';
import { getAllPayroll } from '../../services/payrollService';
import { Employee, AttendanceRecord, PayrollRecord } from '../../types';
import { formatCurrency, getStatusColor } from '../../utils/helpers';
import { Button } from '../../components/common/Button';
import { 
  Users, 
  CalendarCheck, 
  Wallet, 
  CheckCircle2, 
  Clock, 
  UserCheck, 
  ArrowRight,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { isHrOrAdmin } from '../../utils/permissions';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const isManager = user ? isHrOrAdmin(user.role) : false;
  
  // Data State
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [payroll, setPayroll] = useState<PayrollRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Timeclock State
  const [clockedIn, setClockedIn] = useState(false);
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);
  const [clockNote, setClockNote] = useState('');
  const [isSubmittingClock, setIsSubmittingClock] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const emps = await getAllEmployees();
        const atts = await getAllAttendance();
        const pays = await getAllPayroll();
        
        setEmployees(emps);
        setAttendance(atts);
        setPayroll(pays);

        if (user?.employeeId) {
          const todayStr = new Date().toISOString().split('T')[0];
          const matched = atts.find(
            r => r.employeeId === user.employeeId && r.date === todayStr
          );
          if (matched) {
            setTodayRecord(matched);
            setClockedIn(!!matched.checkIn && !matched.checkOut);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user]);

  const handleTimeClock = async () => {
    if (!user?.employeeId) return;
    setIsSubmittingClock(true);
    try {
      if (!clockedIn) {
        // Check in
        const rec = await checkIn(user.employeeId, user.displayName, clockNote);
        setTodayRecord(rec);
        setClockedIn(true);
        setClockNote('');
      } else {
        // Check out
        const rec = await checkOut(user.employeeId);
        setTodayRecord(rec);
        setClockedIn(false);
      }
      // Reload overall list
      const atts = await getAllAttendance();
      setAttendance(atts);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmittingClock(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  // Admin/HR Aggregations
  const activeEmployees = employees.filter(e => e.status === 'active');
  const totalEmployeesCount = employees.length;
  
  const todayStr = new Date().toISOString().split('T')[0];
  const presentTodayCount = attendance.filter(a => a.date === todayStr && (a.status === 'present' || a.status === 'late')).length;
  const pendingPayrollCount = payroll.filter(p => p.status === 'pending').length;

  // Employee Aggregations
  const myAttendance = attendance.filter(a => a.employeeId === user?.employeeId);
  const presentDays = myAttendance.filter(a => a.status === 'present' || a.status === 'late').length;
  const myRecentSalary = payroll.find(p => p.employeeId === user?.employeeId && p.status === 'paid');

  return (
    <div className="space-y-8 font-sans">
      {/* Welcome Banner */}
      <div className="bg-indigo-900 rounded-2xl p-8 text-white relative overflow-hidden shadow-lg shadow-indigo-900/10 border border-indigo-800">
        <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-15 pointer-events-none hidden md:block">
          <svg className="w-full h-full text-indigo-200" viewBox="0 0 100 100" preserveAspectRatio="none" fill="currentColor">
            <polygon points="0,100 100,0 100,100" />
          </svg>
        </div>
        <div className="relative z-10 max-w-2xl">
          <span className="px-3 py-1 bg-indigo-800 text-indigo-300 text-[10px] font-bold tracking-wider uppercase rounded-full border border-indigo-700">
            Workforce Sales CRM v2.0
          </span>
          <h1 className="text-3xl font-bold mt-4 tracking-tight">Welcome Back, {user?.displayName}!</h1>
          <p className="text-indigo-200 text-sm mt-2 leading-relaxed">
            {isManager
              ? 'Analyze outbound leads pipeline conversion metrics, launch virtual telephone dials, review personnel attendance patterns, and access cPanel corporate mail routing in one unified space.'
              : 'Interact with target sales leads, register phone call outcomes, check-in daily shifts, and download your monthly salary slips securely.'}
          </p>
        </div>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {isManager ? (
          <>
            {/* KPI 1: Workforce */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Workforce</p>
                <h3 className="text-3xl font-bold text-slate-900 mt-2">{totalEmployeesCount}</h3>
                <p className="text-xs text-emerald-600 mt-1 font-medium flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  <span>{activeEmployees.length} Active accounts</span>
                </p>
              </div>
              <div className="bg-indigo-50 text-indigo-600 p-4 rounded-2xl">
                <Users className="h-6 w-6" />
              </div>
            </div>

            {/* KPI 2: Daily Attendance */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Checked-In Today</p>
                <h3 className="text-3xl font-bold text-slate-900 mt-2">
                  {presentTodayCount} <span className="text-sm font-medium text-slate-400">/ {activeEmployees.length}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  Attendance rate: {activeEmployees.length ? Math.round((presentTodayCount / activeEmployees.length) * 100) : 0}%
                </p>
              </div>
              <div className="bg-emerald-50 text-emerald-600 p-4 rounded-2xl">
                <CalendarCheck className="h-6 w-6" />
              </div>
            </div>

            {/* KPI 3: Open Payroll */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pending Payrolls</p>
                <h3 className="text-3xl font-bold text-slate-900 mt-2">{pendingPayrollCount}</h3>
                <p className="text-xs text-rose-600 mt-1 font-medium flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>Awaiting HR settlement</span>
                </p>
              </div>
              <div className="bg-amber-50 text-amber-600 p-4 rounded-2xl">
                <Wallet className="h-6 w-6" />
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Employee View - KPI 1 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">My Present Days</p>
                <h3 className="text-3xl font-bold text-slate-900 mt-2">{presentDays} <span className="text-xs text-slate-400 font-normal">days logged</span></h3>
                <p className="text-xs text-emerald-600 mt-1 font-medium">Out of last {myAttendance.length} records</p>
              </div>
              <div className="bg-emerald-50 text-emerald-600 p-4 rounded-2xl">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            </div>

            {/* Employee View - KPI 2 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Shift Timing</p>
                <h3 className="text-xl font-bold text-slate-900 mt-2">09:00 AM - 05:00 PM</h3>
                <p className="text-xs text-slate-500 mt-1 font-medium">Standard Working Hours</p>
              </div>
              <div className="bg-indigo-50 text-indigo-600 p-4 rounded-2xl">
                <Clock className="h-6 w-6" />
              </div>
            </div>

            {/* Employee View - KPI 3 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Latest Net Salary</p>
                <h3 className="text-2xl font-bold text-slate-900 mt-2">
                  {myRecentSalary ? formatCurrency(myRecentSalary.netSalary) : 'N/A'}
                </h3>
                <p className="text-xs text-emerald-600 mt-1 font-medium">
                  {myRecentSalary ? `Paid on ${myRecentSalary.paymentDate}` : 'No recent slips'}
                </p>
              </div>
              <div className="bg-indigo-50 text-indigo-600 p-4 rounded-2xl">
                <Wallet className="h-6 w-6" />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Attendance Chart (Using simple elegant SVG layout) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-semibold text-slate-800">Attendance Statistics</h3>
                <p className="text-xs text-slate-400">Attendance rate over working days</p>
              </div>
              <span className="text-xs font-medium text-slate-400 px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-lg">
                Last 5 Days
              </span>
            </div>
            
            {/* Simple Responsive SVG Chart */}
            <div className="h-48 w-full flex items-end justify-between pt-4 px-2">
              {[
                { label: 'Mon', rate: 95 },
                { label: 'Tue', rate: 100 },
                { label: 'Wed', rate: 85 },
                { label: 'Thu', rate: 90 },
                { label: 'Fri', rate: 95 }
              ].map((bar, i) => (
                <div key={i} className="flex flex-col items-center flex-1 group">
                  <div className="w-12 bg-slate-50 hover:bg-indigo-50/50 rounded-lg h-36 flex items-end justify-center relative p-1 transition-all">
                    {/* Tooltip */}
                    <div className="absolute -top-8 bg-slate-900 text-white text-[10px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none font-mono">
                      {bar.rate}%
                    </div>
                    {/* Bar Fill */}
                    <div 
                      style={{ height: `${bar.rate}%` }}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-md transition-all duration-500 shadow-md shadow-indigo-600/10"
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-500 mt-3">{bar.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent logs or Directory */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-800">
                  {isManager ? 'Recent Shift Registrations' : 'My Recent Log History'}
                </h3>
                <p className="text-xs text-slate-400">Logs from today and past shifts</p>
              </div>
              <Link 
                to="/attendance" 
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                <span>View tracker</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {(isManager ? attendance : myAttendance).slice(0, 5).map((log) => (
                <div key={log.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 bg-slate-100 rounded-full flex items-center justify-center font-bold text-xs text-slate-600 uppercase border border-slate-200">
                      {log.employeeName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-slate-800">{log.employeeName}</h4>
                      <p className="text-xs text-slate-400 font-mono">{log.date} • CheckIn: {log.checkIn}</p>
                    </div>
                  </div>
                  <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${getStatusColor(log.status)}`}>
                    {log.status}
                  </span>
                </div>
              ))}
              {(user?.role === 'admin' || user?.role === 'hr' ? attendance : myAttendance).length === 0 && (
                <div className="p-8 text-center text-slate-400 text-sm">
                  No attendance records logged.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 1 Column (Time Clock & Quick Actions) */}
        <div className="space-y-6">
          {/* Time Clock (Interactive Panel) */}
          {user?.employeeId ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col items-center text-center">
              <div className="bg-indigo-50 text-indigo-600 p-4 rounded-2xl mb-4">
                <UserCheck className="h-7 w-7" />
              </div>
              <h3 className="text-base font-semibold text-slate-800">Personal Shift Clock</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-[200px]">
                {clockedIn ? 'Your shift is currently active.' : 'Log your check-in time for today.'}
              </p>

              {/* Status details if already clocked today */}
              {todayRecord && (
                <div className="mt-4 w-full bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-left space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Date:</span>
                    <span className="font-semibold font-mono text-slate-700">{todayRecord.date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Checked In:</span>
                    <span className="font-semibold font-mono text-slate-700">{todayRecord.checkIn}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Checked Out:</span>
                    <span className="font-semibold font-mono text-slate-700">{todayRecord.checkOut || '-- : --'}</span>
                  </div>
                </div>
              )}

              {/* Note input (only for checking in) */}
              {!clockedIn && !todayRecord?.checkOut && (
                <input
                  type="text"
                  placeholder="Optional check-in comment..."
                  value={clockNote}
                  onChange={(e) => setClockNote(e.target.value)}
                  className="mt-4 w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              )}

              {todayRecord?.checkOut ? (
                <div className="mt-5 w-full p-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 text-xs font-semibold">
                  Shift Completed Successfully
                </div>
              ) : (
                <Button
                  onClick={handleTimeClock}
                  variant={clockedIn ? 'danger' : 'success'}
                  isLoading={isSubmittingClock}
                  className="w-full mt-5 rounded-xl py-2.5 font-semibold"
                >
                  {clockedIn ? 'Clock Out Shift' : 'Clock In Shift'}
                </Button>
              )}
            </div>
          ) : (
            <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 text-center">
              <AlertCircle className="h-8 w-8 text-amber-600 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-amber-800">No Linked Profile</h3>
              <p className="text-xs text-amber-600 mt-1 leading-relaxed">
                Your user session is not bound to a physical Employee entity. Register yourself in the directory to use clock-in tools.
              </p>
            </div>
          )}

          {/* Quick Shortcuts */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
            <h3 className="text-base font-semibold text-slate-800 mb-4">Quick Shortcuts</h3>
            <div className="grid grid-cols-1 gap-2.5">
              <Link 
                to="/leads" 
                className="p-3 bg-indigo-50/50 border border-indigo-100 hover:border-indigo-200 hover:bg-indigo-50 rounded-xl flex items-center justify-between text-xs font-bold text-indigo-700 transition-all cursor-pointer"
              >
                <span className="flex items-center gap-1.5">🎯 Active Leads Pipeline</span>
                <ArrowRight className="h-4 w-4 text-indigo-500" />
              </Link>
              <Link 
                to="/outbound-dialer" 
                className="p-3 bg-emerald-50/45 border border-emerald-100 hover:border-emerald-200 hover:bg-emerald-50 rounded-xl flex items-center justify-between text-xs font-bold text-emerald-700 transition-all cursor-pointer"
              >
                <span className="flex items-center gap-1.5">📞 Virtual Outbound Dialer</span>
                <ArrowRight className="h-4 w-4 text-emerald-500" />
              </Link>
              {isManager ? (
                <>
                  <Link 
                    to="/employees" 
                    className="p-3 bg-slate-50 border border-slate-100 hover:border-slate-200 hover:bg-slate-100/50 rounded-xl flex items-center justify-between text-xs font-medium text-slate-700 transition-all cursor-pointer"
                  >
                    <span>Add New Employee</span>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </Link>
                  <Link 
                    to="/payroll" 
                    className="p-3 bg-slate-50 border border-slate-100 hover:border-slate-200 hover:bg-slate-100/50 rounded-xl flex items-center justify-between text-xs font-medium text-slate-700 transition-all cursor-pointer"
                  >
                    <span>Generate Payslips</span>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </Link>
                </>
              ) : null}
              <Link 
                to="/attendance" 
                className="p-3 bg-slate-50 border border-slate-100 hover:border-slate-200 hover:bg-slate-100/50 rounded-xl flex items-center justify-between text-xs font-medium text-slate-700 transition-all cursor-pointer"
              >
                <span>My Shift Calendar</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
              <Link 
                to="/payroll" 
                className="p-3 bg-slate-50 border border-slate-100 hover:border-slate-200 hover:bg-slate-100/50 rounded-xl flex items-center justify-between text-xs font-medium text-slate-700 transition-all cursor-pointer"
              >
                <span>Download payslips</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
