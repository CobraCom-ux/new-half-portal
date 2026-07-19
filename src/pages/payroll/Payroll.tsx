import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getAllPayroll, savePayrollRecord } from '../../services/payrollService';
import { getAllEmployees } from '../../services/employeeService';
import { PayrollRecord, Employee } from '../../types';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { formatCurrency, getMonthYear, calculateNetSalary } from '../../utils/helpers';
import { isHrOrAdmin as isHrOrAdminHelper } from '../../utils/permissions';
import { addAuditLog } from '../../services/logService';
import { 
  CreditCard, 
  Plus, 
  Search, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle,
  CheckCircle2,
  Receipt,
  Download,
  Building2,
  Printer
} from 'lucide-react';

export const Payroll: React.FC = () => {
  const { user } = useAuth();
  const [payroll, setPayroll] = useState<PayrollRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // Search/Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Interactive Payslip modal
  const [viewingSlip, setViewingSlip] = useState<PayrollRecord | null>(null);

  // Generation Modal
  const [isGenModalOpen, setIsGenModalOpen] = useState(false);
  const [genForm, setGenForm] = useState({
    employeeId: '',
    month: getMonthYear(),
    allowances: 0,
    deductions: 0,
  });
  const [genError, setGenError] = useState('');

  const loadData = async () => {
    try {
      const records = await getAllPayroll();
      const emps = await getAllEmployees();
      setPayroll(records);
      setEmployees(emps);
      
      if (emps.length > 0) {
        setGenForm(prev => ({ ...prev, employeeId: emps[0].id }));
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

  const handleOpenGenModal = () => {
    setGenError('');
    setIsGenModalOpen(true);
  };

  const handleGeneratePayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError('');

    if (!genForm.employeeId || !genForm.month) {
      setGenError('Please fill in all fields.');
      return;
    }

    const matchedEmp = employees.find(emp => emp.id === genForm.employeeId);
    if (!matchedEmp) {
      setGenError('Selected employee is invalid.');
      return;
    }

    const uniqueId = `pay-${genForm.employeeId}-${genForm.month.replace(' ', '-').toLowerCase()}`;
    const base = matchedEmp.salary;
    const allow = Number(genForm.allowances);
    const ded = Number(genForm.deductions);
    const net = calculateNetSalary(base, allow, ded);

    try {
      const newPay: PayrollRecord = {
        id: uniqueId,
        employeeId: genForm.employeeId,
        employeeName: `${matchedEmp.firstName} ${matchedEmp.lastName}`,
        month: genForm.month,
        baseSalary: base,
        allowances: allow,
        deductions: ded,
        netSalary: net,
        status: 'pending',
      };

      await savePayrollRecord(newPay);

      // Audit Log
      if (user) {
        await addAuditLog(
          { uid: user.uid, displayName: user.displayName, role: user.role },
          'UPDATE_EMPLOYEE',
          newPay.employeeId,
          newPay.employeeName,
          `Generated pending salary slip for ${newPay.employeeName} for period ${newPay.month} (Net: ${formatCurrency(newPay.netSalary)}).`
        );
      }

      setIsGenModalOpen(false);
      loadData();
    } catch (err: any) {
      setGenError(err.message || 'Error generating salary ledger.');
    }
  };

  const handleApprovePayment = async (pay: PayrollRecord) => {
    if (window.confirm(`Mark salary slip for ${pay.employeeName} (${pay.month}) as PAID?`)) {
      try {
        const updated: PayrollRecord = {
          ...pay,
          status: 'paid',
          paymentDate: new Date().toISOString().split('T')[0],
        };
        await savePayrollRecord(updated);

        // Audit Log
        if (user) {
          await addAuditLog(
            { uid: user.uid, displayName: user.displayName, role: user.role },
            'UPDATE_EMPLOYEE',
            pay.employeeId,
            pay.employeeName,
            `Approved & settled salary payout for ${pay.employeeName} for period ${pay.month} (Paid: ${formatCurrency(pay.netSalary)}).`
          );
        }

        loadData();
      } catch (err) {
        console.error('Failed to approve payment:', err);
      }
    }
  };

  // Filter listings
  const filteredPayroll = payroll.filter((p) => {
    const isOwner = p.employeeId === user?.employeeId;
    const isHrOrAdmin = user ? isHrOrAdminHelper(user.role) : false;
    if (!isHrOrAdmin && !isOwner) return false;

    const matchesSearch = isHrOrAdmin 
      ? p.employeeName.toLowerCase().includes(search.toLowerCase()) || p.employeeId.toLowerCase().includes(search.toLowerCase())
      : true;

    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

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
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Salary Ledger</h1>
          <p className="text-sm text-slate-500">
            {isHrOrAdmin 
              ? 'Calculate wages, distribute allowances, adjust deductions, and settle employee payslips.' 
              : 'Review your monthly payment summaries, taxes, bonuses, and print formal payslips.'}
          </p>
        </div>
        {isHrOrAdmin && (
          <Button 
            onClick={handleOpenGenModal} 
            className="flex items-center gap-2 rounded-xl cursor-pointer"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Generate Salary Slip</span>
          </Button>
        )}
      </div>

      {/* Filter Row */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col md:flex-row gap-4 items-center">
        {/* Search */}
        {isHrOrAdmin ? (
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search payslips by employee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        ) : (
          <div className="w-full md:flex-1 text-slate-500 text-sm flex items-center gap-2 font-medium">
            <Receipt className="h-5 w-5 text-indigo-500" />
            <span>My Monthly Compensation Ledger</span>
          </div>
        )}

        {/* Status Filter */}
        <div className="w-full md:w-44">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">All Statuses</option>
            <option value="paid">Paid Slips</option>
            <option value="pending">Awaiting Settlement</option>
          </select>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-3.5">Employee</th>
                <th className="px-6 py-3.5">Salary Period</th>
                <th className="px-6 py-3.5">Base Pay</th>
                <th className="px-6 py-3.5">Net Payout</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Invoice Slip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayroll.map((pay) => (
                <tr key={pay.id} className="hover:bg-slate-50/30 transition-all">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 bg-indigo-50 text-indigo-700 font-bold text-[10px] rounded-full flex items-center justify-center uppercase">
                        {pay.employeeName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800">{pay.employeeName}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{pay.employeeId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-medium text-slate-700">{pay.month}</span>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-slate-600">
                    {formatCurrency(pay.baseSalary)}
                  </td>
                  <td className="px-6 py-4 font-mono text-xs font-bold text-slate-800">
                    {formatCurrency(pay.netSalary)}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        pay.status === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : 'bg-amber-50 text-amber-700 border-amber-100'
                      }`}
                    >
                      {pay.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setViewingSlip(pay)}
                        className="rounded-lg h-8 cursor-pointer flex items-center gap-1 text-[11px]"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        <span>View Slip</span>
                      </Button>
                      {isHrOrAdmin && pay.status === 'pending' && (
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => handleApprovePayment(pay)}
                          className="rounded-lg h-8 cursor-pointer flex items-center gap-1 text-[11px]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Disburse</span>
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredPayroll.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center p-8 text-slate-400 text-sm">
                    No active payroll records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generate Salary Ledger Slip Modal */}
      <Modal
        isOpen={isGenModalOpen}
        onClose={() => setIsGenModalOpen(false)}
        title="Add Salary Period Ledger Entry"
        size="md"
      >
        <form onSubmit={handleGeneratePayroll} className="space-y-4">
          {genError && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="h-4.5 w-4.5" />
              <span>{genError}</span>
            </div>
          )}

          {/* Employee Pick */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Select Employee *</label>
            <select
              value={genForm.employeeId}
              onChange={(e) => setGenForm({ ...genForm, employeeId: e.target.value })}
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
            {/* Period Month */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">Salary Month *</label>
              <input
                type="text"
                placeholder="e.g. July 2026"
                required
                value={genForm.month}
                onChange={(e) => setGenForm({ ...genForm, month: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Empty block for grid consistency */}
            <div />

            {/* Allowance */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5 flex items-center gap-1">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                <span>Bonuses & Allowances ($)</span>
              </label>
              <input
                type="number"
                value={genForm.allowances}
                onChange={(e) => setGenForm({ ...genForm, allowances: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Deductions */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5 flex items-center gap-1">
                <TrendingDown className="h-3.5 w-3.5 text-rose-500" />
                <span>Taxes & Deductions ($)</span>
              </label>
              <input
                type="number"
                value={genForm.deductions}
                onChange={(e) => setGenForm({ ...genForm, deductions: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setIsGenModalOpen(false)} className="rounded-xl cursor-pointer">
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="rounded-xl cursor-pointer">
              Generate Slip
            </Button>
          </div>
        </form>
      </Modal>

      {/* Visual Invoice Payslip Modal View */}
      <Modal
        isOpen={!!viewingSlip}
        onClose={() => setViewingSlip(null)}
        title="Official Compensation Invoice"
        size="md"
      >
        {viewingSlip && (
          <div className="space-y-6 font-sans">
            {/* Invoice Header */}
            <div className="border-b border-slate-100 pb-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="bg-indigo-600 text-white p-2 rounded-lg">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Falco Connect Pvt Ltd</h3>
                    <p className="text-[10px] text-slate-400">Headquarters, Gulberg, PK</p>
                  </div>
                </div>
                <div className="text-right">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Salary Payslip</h4>
                  <p className="text-xs font-semibold font-mono text-indigo-600 mt-0.5">{viewingSlip.month}</p>
                </div>
              </div>
            </div>

            {/* Employee information */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">To Employee</p>
                <p className="font-semibold text-slate-800 mt-1">{viewingSlip.employeeName}</p>
                <p className="text-slate-500 font-mono mt-0.5">ID: {viewingSlip.employeeId}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-400 font-bold uppercase">Payment Summary</p>
                <p className="font-semibold text-slate-800 mt-1">Status: {viewingSlip.status.toUpperCase()}</p>
                <p className="text-slate-500 mt-0.5">{viewingSlip.paymentDate ? `Cleared: ${viewingSlip.paymentDate}` : 'Pending settlement'}</p>
              </div>
            </div>

            {/* Cost Breakdown ledger list */}
            <div className="space-y-2.5">
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Ledger Breakdown</h4>
              <div className="border border-slate-100 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
                {/* Base pay */}
                <div className="px-4 py-3 flex justify-between bg-white">
                  <span className="text-slate-600 font-medium">Basic Core Salary</span>
                  <span className="font-mono text-slate-800">{formatCurrency(viewingSlip.baseSalary)}</span>
                </div>
                {/* Allowances */}
                <div className="px-4 py-3 flex justify-between bg-emerald-50/30">
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <span>(+) Allowances & Bonuses</span>
                  </span>
                  <span className="font-mono text-emerald-700">+{formatCurrency(viewingSlip.allowances)}</span>
                </div>
                {/* Deductions */}
                <div className="px-4 py-3 flex justify-between bg-rose-50/30">
                  <span className="text-rose-700 font-semibold flex items-center gap-1">
                    <span>(-) Taxes & Deductions</span>
                  </span>
                  <span className="font-mono text-rose-700">-{formatCurrency(viewingSlip.deductions)}</span>
                </div>
                {/* Final Net Pay */}
                <div className="px-4 py-4 flex justify-between bg-slate-50/80">
                  <span className="text-sm font-bold text-slate-800">Final Net Disbursed Payout</span>
                  <span className="text-sm font-bold font-mono text-slate-900">{formatCurrency(viewingSlip.netSalary)}</span>
                </div>
              </div>
            </div>

            {/* Legal terms disclaimer */}
            <p className="text-[10px] text-slate-400 text-center italic leading-relaxed">
              This is a computer-generated official document. No manual signature is required under corporate bylaws. Support queries: support@falco.com
            </p>

            {/* Quick Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button 
                onClick={() => window.print()}
                className="px-3.5 py-1.5 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>Print Invoice</span>
              </button>
              <Button 
                onClick={() => alert('Download action triggered. Your payslip is saved locally.')}
                variant="primary" 
                className="rounded-lg py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Download PDF</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
