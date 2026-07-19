import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getAllAttendance, saveAttendanceRecordDirectly } from '../../services/attendanceService';
import { getAllEmployees } from '../../services/employeeService';
import { AttendanceRecord, Employee } from '../../types';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { getStatusColor } from '../../utils/helpers';
import { isHrOrAdmin as isHrOrAdminHelper } from '../../utils/permissions';
import { addAuditLog } from '../../services/logService';
import { 
  CalendarRange, 
  Plus, 
  Search, 
  Clock, 
  Filter, 
  AlertCircle,
  FileCheck2,
  CalendarDays,
  Download
} from 'lucide-react';

export const Attendance: React.FC = () => {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  // Manual Log Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    employeeId: '',
    date: new Date().toISOString().split('T')[0],
    checkIn: '09:00 AM',
    checkOut: '05:00 PM',
    status: 'present' as 'present' | 'absent' | 'late' | 'half-day',
    notes: '',
  });

  const loadData = async () => {
    try {
      const records = await getAllAttendance();
      const emps = await getAllEmployees();
      setAttendance(records);
      setEmployees(emps);

      if (emps.length > 0) {
        setFormData(prev => ({ ...prev, employeeId: emps[0].id }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAddModal = () => {
    setFormError('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formData.employeeId || !formData.date || !formData.checkIn) {
      setFormError('Please select employee, date, and check-in time.');
      return;
    }

    const matchedEmp = employees.find(emp => emp.id === formData.employeeId);
    if (!matchedEmp) {
      setFormError('Selected employee is invalid.');
      return;
    }

    try {
      const newRec: AttendanceRecord = {
        id: `att-${formData.employeeId}-${formData.date}`,
        employeeId: formData.employeeId,
        employeeName: `${matchedEmp.firstName} ${matchedEmp.lastName}`,
        date: formData.date,
        checkIn: formData.checkIn,
        checkOut: formData.checkOut || undefined,
        status: formData.status,
        notes: formData.notes,
      };

      await saveAttendanceRecordDirectly(newRec);

      // Audit Log
      if (user) {
        await addAuditLog(
          { uid: user.uid, displayName: user.displayName, role: user.role },
          'MANUAL_ATTENDANCE',
          newRec.employeeId,
          newRec.employeeName,
          `Logged manual retroactive attendance record for ${newRec.employeeName} on ${newRec.date} with status ${newRec.status.toUpperCase()}.`
        );
      }

      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      setFormError(err.message || 'Error saving attendance record.');
    }
  };

  const handleExportAttendance = () => {
    // Generate CSV contents
    const headers = ['Employee ID', 'Employee Name', 'Date', 'Clock In', 'Clock Out', 'Status', 'Notes'];
    const csvRows = [headers.join(',')];

    for (const rec of filteredRecords) {
      const row = [
        `"${rec.employeeId.replace(/"/g, '""')}"`,
        `"${rec.employeeName.replace(/"/g, '""')}"`,
        `"${rec.date.replace(/"/g, '""')}"`,
        `"${(rec.checkIn || '').replace(/"/g, '""')}"`,
        `"${(rec.checkOut || '').replace(/"/g, '""')}"`,
        `"${rec.status.toUpperCase()}"`,
        `"${(rec.notes || '').replace(/"/g, '""')}"`
      ];
      csvRows.push(row.join(','));
    }

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + csvRows.join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link); // Required for FF
    link.click();
    document.body.removeChild(link);
  };

  // Filter logs
  const filteredRecords = attendance.filter((rec) => {
    // Role level separation
    const isOwner = rec.employeeId === user?.employeeId;
    const isHrOrAdmin = user ? isHrOrAdminHelper(user.role) : false;
    if (!isHrOrAdmin && !isOwner) return false;

    const matchesSearch = isHrOrAdmin 
      ? rec.employeeName.toLowerCase().includes(search.toLowerCase()) || rec.employeeId.toLowerCase().includes(search.toLowerCase())
      : true;

    const matchesStatus = statusFilter === 'All' || rec.status === statusFilter;
    const matchesDate = !dateFilter || rec.date === dateFilter;

    return matchesSearch && matchesStatus && matchesDate;
  }).sort((a, b) => b.date.localeCompare(a.date)); // descending dates

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  const isHrOrAdmin = user ? isHrOrAdminHelper(user.role) : false;

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Attendance Logs</h1>
          <p className="text-sm text-slate-500">
            {isHrOrAdmin 
              ? 'Review and manage shift records, manual adjustments, and team logs.' 
              : 'View your clocked working hours, punch times, and monthly log summaries.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button 
            onClick={handleExportAttendance} 
            variant="secondary"
            className="flex items-center gap-2 rounded-xl cursor-pointer"
          >
            <Download className="h-4.5 w-4.5" />
            <span>Export CSV</span>
          </Button>
          {isHrOrAdmin && (
            <Button 
              onClick={handleOpenAddModal} 
              className="flex items-center gap-2 rounded-xl cursor-pointer"
            >
              <Plus className="h-4.5 w-4.5" />
              <span>Add Manual Record</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col md:flex-row gap-4 items-center">
        {/* Search (only for Admin/HR) */}
        {isHrOrAdmin ? (
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by employee name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        ) : (
          <div className="w-full md:flex-1 text-slate-500 text-sm flex items-center gap-2 font-medium">
            <CalendarDays className="h-5 w-5 text-indigo-500" />
            <span>My Shift Summary History</span>
          </div>
        )}

        {/* Date Filter */}
        <div className="w-full md:w-44 flex items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          />
        </div>

        {/* Status Filter */}
        <div className="w-full md:w-36">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">All Statuses</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="late">Late</option>
            <option value="half-day">Half Day</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-3.5">Employee</th>
                <th className="px-6 py-3.5">Date</th>
                <th className="px-6 py-3.5">Clock In</th>
                <th className="px-6 py-3.5">Clock Out</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/30 transition-all">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 bg-indigo-50 text-indigo-700 font-bold text-[10px] rounded-full flex items-center justify-center uppercase">
                        {rec.employeeName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800">{rec.employeeName}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{rec.employeeId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-medium text-slate-700 font-mono">{rec.date}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs text-slate-600 font-mono flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      {rec.checkIn || '-- : --'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs text-slate-600 font-mono flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                      {rec.checkOut || '-- : --'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getStatusColor(rec.status)}`}>
                      {rec.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 max-w-xs truncate">
                    <span className="text-xs text-slate-400 italic">{rec.notes || '--'}</span>
                  </td>
                </tr>
              ))}

              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center p-8 text-slate-400 text-sm">
                    No matching attendance logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Attendance Entry Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Retroactive Attendance Record"
        size="md"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="h-4.5 w-4.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Employee Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Select Employee *</label>
            <select
              value={formData.employeeId}
              onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName} ({emp.employeeIdCode})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Log Date *</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Shift Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="half-day">Half Day</option>
              </select>
            </div>

            {/* Check In */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Check In Time *</label>
              <input
                type="text"
                placeholder="e.g. 09:00 AM"
                required
                value={formData.checkIn}
                onChange={(e) => setFormData({ ...formData, checkIn: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Check Out */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Check Out Time</label>
              <input
                type="text"
                placeholder="e.g. 05:00 PM"
                value={formData.checkOut}
                onChange={(e) => setFormData({ ...formData, checkOut: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Adjustment Note</label>
            <input
              type="text"
              placeholder="e.g. Compensation for machine failure"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)} className="rounded-xl cursor-pointer">
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="rounded-xl cursor-pointer">
              Save Log
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
