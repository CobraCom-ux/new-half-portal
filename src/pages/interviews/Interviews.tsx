import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { hasPermission } from '../../utils/permissions';
import { formatCurrency } from '../../utils/helpers';
import { addAuditLog } from '../../services/logService';
import { getAllEmployees } from '../../services/employeeService';
import { 
  getAllInterviews, 
  saveInterview, 
  deleteInterview 
} from '../../services/interviewService';
import { CandidateInterview, Employee } from '../../types';
import { 
  Briefcase, 
  GraduationCap, 
  MapPin, 
  Phone, 
  User, 
  Plus, 
  Download, 
  Search, 
  Filter, 
  UserCheck, 
  UserX, 
  Send, 
  Edit, 
  Trash2, 
  Clock, 
  HelpCircle,
  FileSpreadsheet,
  Building
} from 'lucide-react';

export const Interviews: React.FC = () => {
  const { user } = useAuth();
  const [candidates, setCandidates] = useState<CandidateInterview[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [assignFilter, setAssignFilter] = useState('All'); // 'All', 'Me', 'Unassigned'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isForwardModalOpen, setIsForwardModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Target Candidate for modifications
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateInterview | null>(null);

  // Form States
  const [formData, setFormData] = useState({
    name: '',
    fatherName: '',
    contactNumber: '',
    experience: '',
    education: '',
    address: '',
    expectedSalary: 0,
    notes: ''
  });

  const [decisionData, setDecisionData] = useState({
    status: 'hired' as 'hired' | 'rejected',
    offerSalary: 0,
    joiningDate: '',
    designation: '',
    notes: ''
  });

  const [forwardSeniorId, setForwardSeniorId] = useState('');

  // Load interviews and seniors
  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getAllInterviews();
      setCandidates(data);
      const emps = await getAllEmployees();
      setEmployees(emps);
    } catch (e) {
      console.error('Failed to load candidate interview data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getSeniors = () => {
    return employees.filter(emp => 
      ['super_admin', 'ceo', 'hr_manager', 'team_lead', 'admin', 'hr'].includes(emp.role) &&
      emp.id !== user?.employeeId
    );
  };

  // Submit Candidate Form Handler (Front Desk / Recruiter)
  const handleSubmitCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const newCandidate: CandidateInterview = {
        id: `cand-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        name: formData.name,
        fatherName: formData.fatherName,
        contactNumber: formData.contactNumber,
        experience: formData.experience,
        education: formData.education,
        address: formData.address,
        expectedSalary: Number(formData.expectedSalary),
        submittedBy: user.employeeId || user.uid,
        submittedByName: user.displayName,
        createdAt: new Date().toISOString(),
        status: 'pending'
      };

      await saveInterview(newCandidate);

      // Audit Log
      await addAuditLog(
        { uid: user.uid, displayName: user.displayName, role: user.role },
        'SUBMIT_INTERVIEW',
        newCandidate.id,
        newCandidate.name,
        `Registered candidate ${newCandidate.name} for an interview (Expected Salary: ${formatCurrency(newCandidate.expectedSalary)}).`
      );

      setIsSubmitModalOpen(false);
      resetForm();
      loadData();
    } catch (err) {
      console.error('Error submitting candidate:', err);
    }
  };

  // Claim Candidate / Assign to Me Handler
  const handleClaimCandidate = async (cand: CandidateInterview) => {
    if (!user) return;

    try {
      const updated: CandidateInterview = {
        ...cand,
        assignedToId: user.employeeId || user.uid,
        assignedToName: user.displayName
      };

      await saveInterview(updated);

      // Audit Log
      await addAuditLog(
        { uid: user.uid, displayName: user.displayName, role: user.role },
        'ASSIGN_INTERVIEW',
        cand.id,
        cand.name,
        `Assigned candidate ${cand.name} to themselves for interview.`
      );

      loadData();
    } catch (err) {
      console.error('Error claiming candidate:', err);
    }
  };

  // Forward to Senior Handler
  const handleForwardToSenior = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedCandidate || !forwardSeniorId) return;

    const senior = employees.find(emp => emp.id === forwardSeniorId);
    if (!senior) return;

    try {
      const updated: CandidateInterview = {
        ...selectedCandidate,
        forwardedToId: senior.id,
        forwardedToName: `${senior.firstName} ${senior.lastName}`,
        notes: `Forwarded to senior interviewer ${senior.firstName} ${senior.lastName}.`
      };

      await saveInterview(updated);

      // Audit Log
      await addAuditLog(
        { uid: user.uid, displayName: user.displayName, role: user.role },
        'FORWARD_INTERVIEW',
        selectedCandidate.id,
        selectedCandidate.name,
        `Forwarded candidate ${selectedCandidate.name} to senior ${senior.firstName} ${senior.lastName}.`
      );

      setIsForwardModalOpen(false);
      setForwardSeniorId('');
      setSelectedCandidate(null);
      loadData();
    } catch (err) {
      console.error('Error forwarding candidate:', err);
    }
  };

  // Decision (Hire/Reject) Submit Handler
  const handleDecisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedCandidate) return;

    try {
      const isHired = decisionData.status === 'hired';
      const updated: CandidateInterview = {
        ...selectedCandidate,
        status: decisionData.status,
        offerSalary: isHired ? Number(decisionData.offerSalary) : undefined,
        joiningDate: isHired ? decisionData.joiningDate : undefined,
        designation: isHired ? decisionData.designation : undefined,
        notes: decisionData.notes || undefined
      };

      await saveInterview(updated);

      // Audit Log
      await addAuditLog(
        { uid: user.uid, displayName: user.displayName, role: user.role },
        'DECIDE_INTERVIEW',
        selectedCandidate.id,
        selectedCandidate.name,
        `Set interview outcome for ${selectedCandidate.name} to ${decisionData.status.toUpperCase()}. Notes: ${decisionData.notes || 'None'}`
      );

      setIsActionModalOpen(false);
      resetDecisionForm();
      setSelectedCandidate(null);
      loadData();
    } catch (err) {
      console.error('Error submitting evaluation decision:', err);
    }
  };

  // Save Edits Handler (when Interviewer fixes typos or details)
  const handleSaveEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedCandidate) return;

    try {
      const updated: CandidateInterview = {
        ...selectedCandidate,
        name: formData.name,
        fatherName: formData.fatherName,
        contactNumber: formData.contactNumber,
        experience: formData.experience,
        education: formData.education,
        address: formData.address,
        expectedSalary: Number(formData.expectedSalary),
        notes: formData.notes || undefined
      };

      await saveInterview(updated);

      // Audit Log
      await addAuditLog(
        { uid: user.uid, displayName: user.displayName, role: user.role },
        'UPDATE_INTERVIEW',
        selectedCandidate.id,
        selectedCandidate.name,
        `Corrected candidate details/typos for ${selectedCandidate.name}.`
      );

      setIsEditModalOpen(false);
      resetForm();
      setSelectedCandidate(null);
      loadData();
    } catch (err) {
      console.error('Error editing candidate info:', err);
    }
  };

  // Delete Candidate Record
  const handleDeleteCandidate = async (cand: CandidateInterview) => {
    if (!user) return;
    if (window.confirm(`Are you sure you want to permanently delete candidate ${cand.name}?`)) {
      try {
        await deleteInterview(cand.id);

        // Audit Log
        await addAuditLog(
          { uid: user.uid, displayName: user.displayName, role: user.role },
          'DELETE_INTERVIEW',
          cand.id,
          cand.name,
          `Permanently deleted candidate ${cand.name} from recruitment logs.`
        );

        loadData();
      } catch (e) {
        console.error('Failed to delete candidate:', e);
      }
    }
  };

  // Reset helper functions
  const resetForm = () => {
    setFormData({
      name: '',
      fatherName: '',
      contactNumber: '',
      experience: '',
      education: '',
      address: '',
      expectedSalary: 0,
      notes: ''
    });
  };

  const resetDecisionForm = () => {
    setDecisionData({
      status: 'hired',
      offerSalary: 0,
      joiningDate: '',
      designation: '',
      notes: ''
    });
  };

  const handleOpenEdit = (cand: CandidateInterview) => {
    setSelectedCandidate(cand);
    setFormData({
      name: cand.name,
      fatherName: cand.fatherName,
      contactNumber: cand.contactNumber,
      experience: cand.experience,
      education: cand.education,
      address: cand.address,
      expectedSalary: cand.expectedSalary,
      notes: cand.notes || ''
    });
    setIsEditModalOpen(true);
  };

  const handleOpenDecision = (cand: CandidateInterview) => {
    setSelectedCandidate(cand);
    setDecisionData({
      status: 'hired',
      offerSalary: cand.expectedSalary,
      joiningDate: '',
      designation: '',
      notes: cand.notes || ''
    });
    setIsActionModalOpen(true);
  };

  const handleOpenForward = (cand: CandidateInterview) => {
    setSelectedCandidate(cand);
    setIsForwardModalOpen(true);
  };

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      'Candidate ID', 
      'Candidate Name', 
      'Father Name', 
      'Contact', 
      'Experience', 
      'Education', 
      'Address', 
      'Expected Salary', 
      'Submitted By', 
      'Submitted On', 
      'Status', 
      'Assigned Interviewer', 
      'Offered Salary', 
      'Joining Date', 
      'Proposed Designation', 
      'Senior Forwarded To', 
      'Evaluation Notes'
    ];

    const csvRows = [headers.join(',')];

    for (const cand of filteredCandidates) {
      const row = [
        `"${cand.id.replace(/"/g, '""')}"`,
        `"${cand.name.replace(/"/g, '""')}"`,
        `"${cand.fatherName.replace(/"/g, '""')}"`,
        `"${cand.contactNumber.replace(/"/g, '""')}"`,
        `"${cand.experience.replace(/"/g, '""')}"`,
        `"${cand.education.replace(/"/g, '""')}"`,
        `"${cand.address.replace(/"/g, '""')}"`,
        `"${cand.expectedSalary}"`,
        `"${cand.submittedByName.replace(/"/g, '""')}"`,
        `"${new Date(cand.createdAt).toLocaleDateString()}"`,
        `"${cand.status.toUpperCase()}"`,
        `"${(cand.assignedToName || 'Unassigned').replace(/"/g, '""')}"`,
        `"${cand.offerSalary || ''}"`,
        `"${cand.joiningDate || ''}"`,
        `"${(cand.designation || '').replace(/"/g, '""')}"`,
        `"${(cand.forwardedToName || '').replace(/"/g, '""')}"`,
        `"${(cand.notes || '').replace(/"/g, '""')}"`
      ];
      csvRows.push(row.join(','));
    }

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + csvRows.join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Recruitment_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Search and Filter candidate list
  const filteredCandidates = candidates.filter(cand => {
    const term = search.toLowerCase();
    const matchesSearch = 
      cand.name.toLowerCase().includes(term) ||
      cand.fatherName.toLowerCase().includes(term) ||
      cand.contactNumber.toLowerCase().includes(term) ||
      cand.education.toLowerCase().includes(term) ||
      (cand.designation || '').toLowerCase().includes(term);

    const matchesStatus = statusFilter === 'All' || cand.status === statusFilter;

    let matchesAssignee = true;
    if (assignFilter === 'Me') {
      matchesAssignee = cand.assignedToId === (user?.employeeId || user?.uid);
    } else if (assignFilter === 'Unassigned') {
      matchesAssignee = !cand.assignedToId;
    }

    let matchesDate = true;
    if (startDate) {
      matchesDate = matchesDate && new Date(cand.createdAt) >= new Date(startDate + 'T00:00:00');
    }
    if (endDate) {
      matchesDate = matchesDate && new Date(cand.createdAt) <= new Date(endDate + 'T23:59:59');
    }

    return matchesSearch && matchesStatus && matchesAssignee && matchesDate;
  });

  // Calculate statistics
  const totalCount = candidates.length;
  const pendingCount = candidates.filter(c => c.status === 'pending').length;
  const hiredCount = candidates.filter(c => c.status === 'hired').length;
  const rejectedCount = candidates.filter(c => c.status === 'rejected').length;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  const isInterviewer = user ? hasPermission(user.role, 'MANAGE_INTERVIEWS') : false;

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Building className="h-6 w-6 text-indigo-600" />
            <span>Recruitment & Interviews</span>
          </h1>
          <p className="text-sm text-slate-500">
            Submit candidate inquiries, evaluate qualifications, and manage interview assignments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button 
            onClick={handleExportCSV} 
            variant="secondary"
            className="flex items-center gap-2 rounded-xl cursor-pointer"
          >
            <Download className="h-4.5 w-4.5" />
            <span>Export CSV</span>
          </Button>
          <Button 
            onClick={() => { resetForm(); setIsSubmitModalOpen(true); }}
            className="flex items-center gap-2 rounded-xl cursor-pointer"
          >
            <Plus className="h-4.5 w-4.5" />
            <span>Register Candidate</span>
          </Button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Applicants</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{totalCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
          <p className="text-xs font-semibold text-amber-500 uppercase tracking-wider">Pending Interview</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{pendingCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
          <p className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">Hired Offerees</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{hiredCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
          <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider">Rejected Applicants</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{rejectedCount}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs space-y-3.5">
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search candidates by name, phone, education..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="w-full md:w-44 flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="hired">Hired</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {isInterviewer && (
            <div className="w-full md:w-48 flex items-center gap-2">
              <User className="h-4 w-4 text-slate-400 shrink-0" />
              <select
                value={assignFilter}
                onChange={(e) => setAssignFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="All">All Assignments</option>
                <option value="Me">Assigned to Me</option>
                <option value="Unassigned">Unassigned</option>
              </select>
            </div>
          )}
        </div>

        {/* Date Filter sub-row */}
        <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-slate-100/70">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Clock className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Filter by Registration Date:</span>
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-[11px] font-medium text-slate-400">From</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-[11px] font-medium text-slate-400">To</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            />
          </div>

          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => { setStartDate(''); setEndDate(''); }}
              className="text-[11px] font-bold text-rose-500 hover:text-rose-700 transition cursor-pointer"
            >
              Reset Dates
            </button>
          )}
        </div>
      </div>

      {/* Main content table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-3.5">Candidate Details</th>
                <th className="px-6 py-3.5">Background & Education</th>
                <th className="px-6 py-3.5">Expected Salary</th>
                <th className="px-6 py-3.5">Submission Details</th>
                <th className="px-6 py-3.5">Status & Assignment</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCandidates.map((cand) => (
                <tr key={cand.id} className="hover:bg-slate-50/30 transition-all">
                  {/* Candidate Profile Info */}
                  <td className="px-6 py-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">{cand.name}</h4>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">S/O, D/O: {cand.fatherName}</p>
                      
                      <div className="flex flex-col gap-1 mt-2">
                        <span className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                          <span>{cand.contactNumber}</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-slate-500">
                          <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-xs">{cand.address}</span>
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Qualifications */}
                  <td className="px-6 py-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                        <span className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md">
                          Exp: {cand.experience}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
                        <span className="text-xs text-slate-600 font-medium">
                          {cand.education}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Expected / Offered Salary */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <p className="text-xs text-slate-500 font-medium">Expected:</p>
                      <p className="text-sm font-bold text-slate-800 font-mono">{formatCurrency(cand.expectedSalary)}</p>
                      {cand.status === 'hired' && cand.offerSalary && (
                        <div className="mt-1">
                          <p className="text-[10px] text-emerald-600 font-semibold uppercase">Offered:</p>
                          <p className="text-xs font-bold text-emerald-600 font-mono">{formatCurrency(cand.offerSalary)}</p>
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Submitted Details */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-xs space-y-1">
                      <p className="text-slate-400">By: <span className="font-semibold text-slate-700">{cand.submittedByName}</span></p>
                      <div className="flex items-center gap-1 text-slate-400">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(cand.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </td>

                  {/* Status & Assignment */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="space-y-2">
                      {/* Status badge */}
                      <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${
                        cand.status === 'hired'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                          : cand.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700 border-rose-100'
                          : 'bg-amber-50 text-amber-700 border-amber-100'
                      }`}>
                        {cand.status}
                      </span>

                      {/* Assignment and Forwarding */}
                      <div className="text-[11px] text-slate-500">
                        {cand.assignedToId ? (
                          <p>Interviewer: <span className="font-semibold text-slate-700">{cand.assignedToName}</span></p>
                        ) : (
                          <p className="text-slate-400 italic">No interviewer claimed</p>
                        )}
                        {cand.forwardedToId && (
                          <p className="text-indigo-600 font-semibold mt-0.5">↳ Sent to: {cand.forwardedToName}</p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Action buttons */}
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {isInterviewer ? (
                        <>
                          {/* Claim button if unassigned */}
                          {!cand.assignedToId && (
                            <button
                              onClick={() => handleClaimCandidate(cand)}
                              className="p-1.5 hover:bg-indigo-50 rounded-lg text-indigo-500 hover:text-indigo-700 transition cursor-pointer"
                              title="Assign To Me"
                            >
                              <UserCheck className="h-4.5 w-4.5" />
                            </button>
                          )}

                          {/* Evaluation & Decision Action button */}
                          {cand.status === 'pending' && (
                            <button
                              onClick={() => handleOpenDecision(cand)}
                              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-indigo-600 transition cursor-pointer"
                              title="Evaluate (Hire/Reject)"
                            >
                              <UserX className="h-4.5 w-4.5" />
                            </button>
                          )}

                          {/* Send to Senior forwarding button */}
                          {cand.status === 'pending' && (
                            <button
                              onClick={() => handleOpenForward(cand)}
                              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-indigo-600 transition cursor-pointer"
                              title="Send to Senior"
                            >
                              <Send className="h-4 w-4" />
                            </button>
                          )}
                        </>
                      ) : null}

                      {/* Edit Details (Correction - Allowed to Creator and all Interviewers) */}
                      {(isInterviewer || cand.submittedBy === (user?.employeeId || user?.uid)) && (
                        <button
                          onClick={() => handleOpenEdit(cand)}
                          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600 transition cursor-pointer"
                          title="Correct Information"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                      )}

                      {/* Delete Candidate */}
                      {isInterviewer && (
                        <button
                          onClick={() => handleDeleteCandidate(cand)}
                          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-rose-600 transition cursor-pointer"
                          title="Delete Application"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredCandidates.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center p-12 text-slate-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <HelpCircle className="h-8 w-8 text-slate-300" />
                      <p className="text-sm font-semibold">No candidates found</p>
                      <p className="text-xs text-slate-400 max-w-xs">Register your first applicant or refine your search parameters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: REGISTER CANDIDATE */}
      <Modal 
        isOpen={isSubmitModalOpen} 
        onClose={() => setIsSubmitModalOpen(false)} 
        title="Register New Interview Candidate"
      >
        <form onSubmit={handleSubmitCandidate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Muhammad Hamza"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Father's Name *</label>
              <input
                type="text"
                required
                value={formData.fatherName}
                onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Zubair Ahmed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Contact Number *</label>
              <input
                type="text"
                required
                value={formData.contactNumber}
                onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="+92 312 3456789"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Expected Salary (USD) *</label>
              <input
                type="number"
                required
                value={formData.expectedSalary || ''}
                onChange={(e) => setFormData({ ...formData, expectedSalary: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="1200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Experience (e.g. 3 Years, Fresh) *</label>
              <input
                type="text"
                required
                value={formData.experience}
                onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="2.5 Years"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Education Qualification *</label>
              <input
                type="text"
                required
                value={formData.education}
                onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="BS Information Technology"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Current Residential Address *</label>
            <input
              type="text"
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="House 42, Block B, Model Town, Lahore"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setIsSubmitModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Register Candidate
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: EDIT / CORRECT DETAILS */}
      <Modal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        title="Correct Candidate Details"
      >
        <form onSubmit={handleSaveEdits} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Full Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Father's Name</label>
              <input
                type="text"
                required
                value={formData.fatherName}
                onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Contact Number</label>
              <input
                type="text"
                required
                value={formData.contactNumber}
                onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Expected Salary</label>
              <input
                type="number"
                required
                value={formData.expectedSalary}
                onChange={(e) => setFormData({ ...formData, expectedSalary: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Experience</label>
              <input
                type="text"
                required
                value={formData.experience}
                onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Education</label>
              <input
                type="text"
                required
                value={formData.education}
                onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Residential Address</label>
            <input
              type="text"
              required
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Notes / Discrepancy corrections</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 min-h-16"
              placeholder="Corrected misspellings entered by desk staff..."
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Save Corrections
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: SUBMIT EVALUATION DECISION (HIRE/REJECT) */}
      <Modal 
        isOpen={isActionModalOpen} 
        onClose={() => setIsActionModalOpen(false)} 
        title={`Evaluate Candidate: ${selectedCandidate?.name}`}
      >
        <form onSubmit={handleDecisionSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Recruitment Outcome</label>
            <div className="flex gap-4 mt-1.5">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  value="hired"
                  checked={decisionData.status === 'hired'}
                  onChange={() => setDecisionData({ ...decisionData, status: 'hired' })}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="flex items-center gap-1 text-emerald-600"><UserCheck className="h-4 w-4" /> Hire Applicant</span>
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="status"
                  value="rejected"
                  checked={decisionData.status === 'rejected'}
                  onChange={() => setDecisionData({ ...decisionData, status: 'rejected' })}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="flex items-center gap-1 text-rose-600"><UserX className="h-4 w-4" /> Reject Applicant</span>
              </label>
            </div>
          </div>

          {decisionData.status === 'hired' && (
            <div className="space-y-4 p-4 bg-slate-50/50 border border-slate-100 rounded-xl">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Proposed Designation *</label>
                <input
                  type="text"
                  required
                  value={decisionData.designation}
                  onChange={(e) => setDecisionData({ ...decisionData, designation: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="UI/UX Lead Designer"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Offered Monthly Salary ($) *</label>
                  <input
                    type="number"
                    required
                    value={decisionData.offerSalary || ''}
                    onChange={(e) => setDecisionData({ ...decisionData, offerSalary: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    placeholder="3500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Expected Joining Date *</label>
                  <input
                    type="date"
                    required
                    value={decisionData.joiningDate}
                    onChange={(e) => setDecisionData({ ...decisionData, joiningDate: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Interviewer Evaluation Notes</label>
            <textarea
              required
              value={decisionData.notes}
              onChange={(e) => setDecisionData({ ...decisionData, notes: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 min-h-24"
              placeholder="Candidate showed strong technical expertise, great communication, and aligned cultural values."
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setIsActionModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Submit Assessment
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: FORWARD TO SENIOR */}
      <Modal 
        isOpen={isForwardModalOpen} 
        onClose={() => setIsForwardModalOpen(false)} 
        title={`Forward Candidate: ${selectedCandidate?.name}`}
      >
        <form onSubmit={handleForwardToSenior} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Select Senior Officer *</label>
            <select
              required
              value={forwardSeniorId}
              onChange={(e) => setForwardSeniorId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="">-- Select Senior --</option>
              {getSeniors().map((senior) => (
                <option key={senior.id} value={senior.id}>
                  {senior.firstName} {senior.lastName} ({senior.designation})
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-indigo-50 text-indigo-700 rounded-lg text-xs leading-relaxed font-medium">
            This action will mark the candidate file as forwarded and set the assigned reviewer to the selected senior. An audit log will be registered.
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setIsForwardModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              Forward Application
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
