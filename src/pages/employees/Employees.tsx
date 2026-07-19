import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getAllEmployees, saveEmployee, deleteEmployee } from '../../services/employeeService';
import { Employee, UserRole } from '../../types';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { formatCurrency, generateEmployeeIdCode } from '../../utils/helpers';
import { hasPermission } from '../../utils/permissions';
import { addAuditLog } from '../../services/logService';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  Filter, 
  Eye, 
  Mail, 
  Phone, 
  Briefcase, 
  Calendar,
  AlertCircle,
  UserCheck,
  UserX
} from 'lucide-react';

export const Employees: React.FC = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  
  // View Modal
  const [viewingEmployee, setViewingEmployee] = useState<Employee | null>(null);

  // Form States
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    department: 'Engineering',
    designation: '',
    role: 'employee' as UserRole,
    joiningDate: '',
    salary: 3000,
    status: 'active' as 'active' | 'inactive',
  });
  const [formError, setFormError] = useState('');

  const loadEmployees = async () => {
    try {
      const data = await getAllEmployees();
      setEmployees(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const handleOpenAddModal = () => {
    setEditingEmployee(null);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      department: 'Engineering',
      designation: '',
      role: 'employee',
      joiningDate: new Date().toISOString().split('T')[0],
      salary: 3500,
      status: 'active',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setFormData({
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email,
      phone: emp.phone,
      department: emp.department,
      designation: emp.designation,
      role: emp.role,
      joiningDate: emp.joiningDate,
      salary: emp.salary,
      status: emp.status,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Validations
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.designation) {
      setFormError('Please fill in all required fields.');
      return;
    }

    try {
      const isNew = !editingEmployee;
      const nextId = editingEmployee ? editingEmployee.id : `emp-${Date.now()}`;
      const nextCode = editingEmployee 
        ? editingEmployee.employeeIdCode 
        : generateEmployeeIdCode(employees.length);

      const toSave: Employee = {
        id: nextId,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        department: formData.department,
        designation: formData.designation,
        role: formData.role,
        joiningDate: formData.joiningDate,
        salary: Number(formData.salary),
        status: formData.status,
        employeeIdCode: nextCode,
      };

      await saveEmployee(toSave);
      
      // Audit log
      if (user) {
        await addAuditLog(
          { uid: user.uid, displayName: user.displayName, role: user.role },
          isNew ? 'CREATE_EMPLOYEE' : 'UPDATE_EMPLOYEE',
          toSave.id,
          `${toSave.firstName} ${toSave.lastName}`,
          isNew 
            ? `Registered new employee profile: ${toSave.firstName} ${toSave.lastName} as ${toSave.designation} (${toSave.employeeIdCode}) with role '${toSave.role}'.`
            : `Updated profile details for ${toSave.firstName} ${toSave.lastName} (${toSave.employeeIdCode}).`
        );
      }

      setIsModalOpen(false);
      loadEmployees();
    } catch (err: any) {
      setFormError(err.message || 'Error saving employee details.');
    }
  };

  const handleDelete = async (emp: Employee) => {
    if (window.confirm(`Are you sure you want to remove ${emp.firstName} ${emp.lastName} from the records?`)) {
      try {
        await deleteEmployee(emp.id);
        
        // Audit log
        if (user) {
          await addAuditLog(
            { uid: user.uid, displayName: user.displayName, role: user.role },
            'DELETE_EMPLOYEE',
            emp.id,
            `${emp.firstName} ${emp.lastName}`,
            `Removed employee record for ${emp.firstName} ${emp.lastName} (${emp.employeeIdCode}).`
          );
        }
        
        loadEmployees();
      } catch (e: any) {
        alert('Failed to delete employee: ' + e.message);
      }
    }
  };

  const handleToggleStatus = async (emp: Employee) => {
    const nextStatus = emp.status === 'active' ? 'inactive' : 'active';
    const updated: Employee = {
      ...emp,
      status: nextStatus
    };
    try {
      await saveEmployee(updated);
      
      // Audit log
      if (user) {
        await addAuditLog(
          { uid: user.uid, displayName: user.displayName, role: user.role },
          nextStatus === 'active' ? 'ACTIVATE_ACCOUNT' : 'DEACTIVATE_ACCOUNT',
          emp.id,
          `${emp.firstName} ${emp.lastName}`,
          `${nextStatus === 'active' ? 'Activated' : 'Deactivated'} account for employee ${emp.firstName} ${emp.lastName} (${emp.employeeIdCode}).`
        );
      }
      
      loadEmployees();
    } catch (err: any) {
      alert('Failed to toggle status: ' + err.message);
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const fullName = `${emp.firstName} ${emp.lastName}`.toLowerCase();
    const matchesSearch = fullName.includes(search.toLowerCase()) || 
      emp.email.toLowerCase().includes(search.toLowerCase()) ||
      emp.employeeIdCode.toLowerCase().includes(search.toLowerCase()) ||
      emp.designation.toLowerCase().includes(search.toLowerCase()) ||
      emp.role.toLowerCase().includes(search.toLowerCase());

    const matchesDept = deptFilter === 'All' || emp.department === deptFilter;
    const matchesStatus = statusFilter === 'All' || emp.status === statusFilter;

    return matchesSearch && matchesDept && matchesStatus;
  });

  const departments = ['All', 'Administration', 'Human Resources', 'Engineering', 'Product Design', 'Marketing'];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Header and Add Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Staff Register</h1>
          <p className="text-sm text-slate-500">Manage organizational members, departments, roles, and profiles.</p>
        </div>
        {user && hasPermission(user.role, 'MANAGE_EMPLOYEES') && (
          <Button 
            onClick={handleOpenAddModal} 
            className="flex items-center gap-2 rounded-xl cursor-pointer"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Add Employee</span>
          </Button>
        )}
      </div>

      {/* Filters and Search Panel */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col md:flex-row gap-4 items-center">
        {/* Search */}
        <div className="relative w-full md:flex-1">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email or employee ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {/* Dept Filter */}
        <div className="w-full md:w-48 flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400 shrink-0" />
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="w-full md:w-36 flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Employee List Grid */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-3.5">Employee ID & Name</th>
                <th className="px-6 py-3.5">Department & Job Title</th>
                <th className="px-6 py-3.5">Contact Email</th>
                <th className="px-6 py-3.5">Base Salary</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50/30 transition-all">
                  {/* Name */}
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 bg-indigo-50 text-indigo-700 font-bold text-xs rounded-full flex items-center justify-center border border-indigo-100 uppercase">
                        {emp.firstName[0]}
                        {emp.lastName[0]}
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-800">
                          {emp.firstName} {emp.lastName}
                        </h4>
                        <span className="text-[10px] font-mono text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                          {emp.employeeIdCode}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Title & Dept */}
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{emp.designation}</p>
                      <p className="text-xs text-slate-400">{emp.department}</p>
                    </div>
                  </td>

                  {/* Contact */}
                  <td className="px-6 py-4">
                    <p className="text-xs font-mono text-slate-600">{emp.email}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{emp.phone || 'No phone'}</p>
                  </td>

                  {/* Salary */}
                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-slate-800 font-mono">
                      {formatCurrency(emp.salary)}
                    </p>
                  </td>

                  {/* Status */}
                  <td className="px-6 py-4">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        emp.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      {emp.status}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setViewingEmployee(emp)}
                        className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition cursor-pointer"
                        title="View profile"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {user && hasPermission(user.role, 'MANAGE_EMPLOYEES') && (
                        <>
                          <button
                            onClick={() => handleToggleStatus(emp)}
                            className={`p-1.5 rounded-lg transition cursor-pointer ${
                              emp.status === 'active'
                                ? 'hover:bg-amber-50 text-slate-400 hover:text-amber-600'
                                : 'hover:bg-emerald-50 text-slate-400 hover:text-emerald-600'
                            }`}
                            title={emp.status === 'active' ? 'Deactivate Account' : 'Activate Account'}
                          >
                            {emp.status === 'active' ? (
                              <UserX className="h-4.5 w-4.5 text-amber-500" />
                            ) : (
                              <UserCheck className="h-4.5 w-4.5 text-emerald-500" />
                            )}
                          </button>
                          <button
                            onClick={() => handleOpenEditModal(emp)}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600 transition cursor-pointer"
                            title="Edit profile"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(emp)}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-rose-600 transition cursor-pointer"
                            title="Delete employee"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredEmployees.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center p-8 text-slate-400 text-sm">
                    No active records match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Dialog Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEmployee ? 'Modify Employee Profile' : 'Register New Employee'}
        size="lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-5">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="h-4.5 w-4.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {/* First Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">First Name *</label>
              <input
                type="text"
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Last Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Last Name *</label>
              <input
                type="text"
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Work Email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Phone Number</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+92 300 0000000"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Department */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Department</label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                {departments.slice(1).map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            {/* Designation */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Job Title *</label>
              <input
                type="text"
                required
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                placeholder="e.g. Frontend Developer"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Role (Access Permission level) */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Platform Role</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="super_admin">Super Admin</option>
                <option value="ceo">CEO</option>
                <option value="hr_manager">HR Manager</option>
                <option value="team_lead">Team Lead</option>
                <option value="employee">Employee</option>
                <option value="qa">QA</option>
                <option value="admin">System Admin (Legacy)</option>
                <option value="hr">HR Manager (Legacy)</option>
              </select>
            </div>

            {/* Joining Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Joining Date</label>
              <input
                type="date"
                value={formData.joiningDate}
                onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              />
            </div>

            {/* Base Salary */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Base Salary ($)</label>
              <input
                type="number"
                value={formData.salary}
                onChange={(e) => setFormData({ ...formData, salary: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)} className="rounded-xl cursor-pointer">
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="rounded-xl cursor-pointer">
              {editingEmployee ? 'Save Changes' : 'Register Profile'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Profile Detail Modal */}
      <Modal
        isOpen={!!viewingEmployee}
        onClose={() => setViewingEmployee(null)}
        title="Employee File View"
        size="md"
      >
        {viewingEmployee && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
              <div className="h-16 w-16 bg-indigo-50 text-indigo-700 text-xl font-bold rounded-2xl flex items-center justify-center border border-indigo-100 uppercase">
                {viewingEmployee.firstName[0]}
                {viewingEmployee.lastName[0]}
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded">
                  {viewingEmployee.employeeIdCode}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  {viewingEmployee.firstName} {viewingEmployee.lastName}
                </h3>
                <p className="text-xs text-slate-500">{viewingEmployee.designation}</p>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Contact & Employment Information</h4>
              <div className="grid grid-cols-2 gap-4 text-xs">
                {/* Email */}
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                  <div className="truncate">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">Work Email</p>
                    <p className="font-mono text-slate-700 font-medium truncate">{viewingEmployee.email}</p>
                  </div>
                </div>

                {/* Phone */}
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 flex items-center gap-2">
                  <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">Phone Number</p>
                    <p className="font-mono text-slate-700 font-medium">{viewingEmployee.phone || 'N/A'}</p>
                  </div>
                </div>

                {/* Dept */}
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">Department</p>
                    <p className="text-slate-700 font-medium">{viewingEmployee.department}</p>
                  </div>
                </div>

                {/* Date */}
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase">Joining Date</p>
                    <p className="text-slate-700 font-medium">{viewingEmployee.joiningDate || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Finance details */}
              <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100/30 flex justify-between items-center">
                <div>
                  <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider">Salary Profile</p>
                  <p className="text-lg font-bold text-slate-800 font-mono mt-0.5">{formatCurrency(viewingEmployee.salary)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</p>
                  <span className={`text-[10px] font-bold mt-1 inline-block px-2 py-0.5 rounded-full border ${
                    viewingEmployee.status === 'active' 
                      ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
                      : 'bg-slate-100 border-slate-200 text-slate-500'
                  }`}>
                    {viewingEmployee.status.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <Button onClick={() => setViewingEmployee(null)} variant="secondary" className="rounded-xl cursor-pointer">
                Close file
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
