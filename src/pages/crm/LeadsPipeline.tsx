import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Lead, Employee } from '../../types';
import { getAllLeads, saveLead, deleteLead } from '../../services/crmService';
import { getAllEmployees } from '../../services/employeeService';
import { Button } from '../../components/common/Button';
import { 
  Plus, 
  Search, 
  Filter, 
  DollarSign, 
  Phone, 
  Mail, 
  Briefcase, 
  User, 
  Clock, 
  Trash2, 
  CheckCircle, 
  AlertCircle,
  TrendingUp,
  X,
  FileText,
  UserPlus
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PIPELINE_STATUSES = [
  { key: 'new', label: 'New Leads', color: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
  { key: 'contacted', label: 'Contacted', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20' },
  { key: 'in_progress', label: 'In Progress', color: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' },
  { key: 'qualified', label: 'Qualified', color: 'bg-purple-500/10 text-purple-500 border-purple-500/20' },
  { key: 'won', label: 'Closed Won', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' },
  { key: 'lost', label: 'Closed Lost', color: 'bg-rose-500/10 text-rose-500 border-rose-500/20' }
] as const;

export const LeadsPipeline: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSource, setFilterSource] = useState('all');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  // New Lead form state
  const [formName, setFormName] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formValue, setFormValue] = useState(1000);
  const [formSource, setFormSource] = useState('Website Form');
  const [formNotes, setFormNotes] = useState('');
  const [formAgentId, setFormAgentId] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const [l, emps] = await Promise.all([getAllLeads(), getAllEmployees()]);
        setLeads(l);
        setEmployees(emps.filter(e => e.status === 'active'));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formCompany || !formPhone) {
      alert('Name, Company and Phone are required.');
      return;
    }

    const matchedAgent = employees.find(emp => emp.id === formAgentId);

    const newLead: Lead = {
      id: `lead-${Date.now()}`,
      name: formName,
      company: formCompany,
      email: formEmail,
      phone: formPhone,
      status: 'new',
      value: Number(formValue),
      source: formSource,
      notes: formNotes,
      assignedAgentId: formAgentId || undefined,
      assignedAgentName: matchedAgent ? `${matchedAgent.firstName} ${matchedAgent.lastName}` : undefined,
      createdAt: new Date().toISOString()
    };

    try {
      const saved = await saveLead(newLead);
      setLeads(prev => [saved, ...prev]);
      setIsAddModalOpen(false);
      // reset form
      setFormName('');
      setFormCompany('');
      setFormEmail('');
      setFormPhone('');
      setFormValue(1000);
      setFormNotes('');
      setFormAgentId('');
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateLeadStatus = async (leadId: string, newStatus: Lead['status']) => {
    const matched = leads.find(l => l.id === leadId);
    if (!matched) return;

    const updated = { ...matched, status: newStatus };
    try {
      await saveLead(updated);
      setLeads(prev => prev.map(l => l.id === leadId ? updated : l));
      if (selectedLead?.id === leadId) {
        setSelectedLead(updated);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAssignAgent = async (leadId: string, agentId: string) => {
    const matchedLead = leads.find(l => l.id === leadId);
    if (!matchedLead) return;

    const matchedAgent = employees.find(emp => emp.id === agentId);
    const updated = {
      ...matchedLead,
      assignedAgentId: agentId || undefined,
      assignedAgentName: matchedAgent ? `${matchedAgent.firstName} ${matchedAgent.lastName}` : undefined
    };

    try {
      await saveLead(updated);
      setLeads(prev => prev.map(l => l.id === leadId ? updated : l));
      if (selectedLead?.id === leadId) {
        setSelectedLead(updated);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this lead?')) return;
    try {
      await deleteLead(id);
      setLeads(prev => prev.filter(l => l.id !== id));
      setSelectedLead(null);
    } catch (e) {
      console.error(e);
    }
  };

  // Drag and Drop simulation helper
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, status: Lead['status']) => {
    const id = e.dataTransfer.getData('text/plain');
    if (id) {
      handleUpdateLeadStatus(id, status);
    }
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
  };

  // Filtering & searching
  const filteredLeads = leads.filter(l => {
    const matchesSearch = 
      l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.phone.includes(searchQuery) ||
      (l.assignedAgentName && l.assignedAgentName.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesSource = filterSource === 'all' || l.source === filterSource;

    return matchesSearch && matchesSource;
  });

  const totalPipelineValue = filteredLeads.reduce((sum, l) => l.status !== 'lost' ? sum + l.value : sum, 0);

  return (
    <div className="space-y-6 font-sans">
      {/* CRM Heading Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 text-white p-6 rounded-2xl border border-slate-800">
        <div>
          <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold tracking-wider uppercase rounded-full border border-indigo-500/20">
            Workforce CRM
          </span>
          <h1 className="text-2xl font-bold tracking-tight mt-2">Active Sales & Leads Pipeline</h1>
          <p className="text-slate-400 text-xs mt-1">
            Manage high-conversion outbound accounts, monitor agent assignments, and monitor lead value.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-slate-850/80 px-4 py-2 border border-slate-800 rounded-xl text-right">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Active Pipeline</p>
            <p className="text-lg font-bold text-emerald-400 font-mono">${totalPipelineValue.toLocaleString()}</p>
          </div>
          <Button 
            onClick={() => setIsAddModalOpen(true)}
            variant="primary" 
            className="rounded-xl flex items-center gap-1.5 px-4 py-2.5 font-semibold text-xs shadow-lg shadow-indigo-600/20 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Outbound Lead</span>
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-96">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder="Search lead, company, phone, or agent..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <span className="text-xs text-slate-400 shrink-0 font-medium flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" /> Filter Source:
          </span>
          <select
            value={filterSource}
            onChange={(e) => setFilterSource(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-600 text-xs py-2 px-3 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 w-full md:w-44"
          >
            <option value="all">All Sources</option>
            <option value="Website Form">Website Form</option>
            <option value="Direct Referral">Direct Referral</option>
            <option value="Enterprise Request">Enterprise Request</option>
            <option value="Cold Outreach">Cold Outreach</option>
            <option value="Ad Campaign">Ad Campaign</option>
            <option value="Web Search">Web Search</option>
            <option value="Inbound Request">Inbound Request</option>
          </select>
        </div>
      </div>

      {/* Kanban Board Container */}
      <div className="overflow-x-auto pb-4">
        <div className="flex gap-4 min-w-[1200px] h-[640px]">
          {PIPELINE_STATUSES.map(col => {
            const columnLeads = filteredLeads.filter(l => l.status === col.key);
            const columnTotalValue = columnLeads.reduce((sum, l) => sum + l.value, 0);

            return (
              <div 
                key={col.key} 
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, col.key)}
                className="flex-1 bg-slate-50/70 border border-slate-100 rounded-2xl p-4 flex flex-col h-full"
              >
                {/* Column Header */}
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${col.color}`}>
                      {col.label}
                    </span>
                    <span className="text-slate-400 text-xs font-mono">({columnLeads.length})</span>
                  </div>
                  <span className="text-xs font-bold font-mono text-slate-500">${columnTotalValue.toLocaleString()}</span>
                </div>

                {/* Column Body - Leads Cards List */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {columnLeads.map(lead => (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, lead.id)}
                      onClick={() => setSelectedLead(lead)}
                      className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm hover:shadow-md hover:border-slate-200 transition-all duration-200 cursor-grab active:cursor-grabbing space-y-3.5 relative"
                    >
                      <div className="flex justify-between items-start gap-1">
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 hover:text-indigo-600 line-clamp-1">{lead.name}</h4>
                          <p className="text-[10px] font-medium text-slate-400 line-clamp-1">{lead.company}</p>
                        </div>
                        <span className="text-xs font-bold text-indigo-600 font-mono shrink-0">${lead.value}</span>
                      </div>

                      <div className="text-[10.5px] text-slate-500 bg-slate-50/50 border border-slate-100 rounded-lg p-2 leading-relaxed line-clamp-2">
                        {lead.notes}
                      </div>

                      <div className="flex justify-between items-center pt-2.5 border-t border-slate-100 text-[10px] text-slate-400">
                        <span className="font-medium bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-md text-[9px]">
                          {lead.source}
                        </span>
                        
                        <div className="flex items-center gap-1 shrink-0 font-medium text-slate-500">
                          <User className="h-3 w-3 text-indigo-400" />
                          <span className="max-w-[70px] truncate">{lead.assignedAgentName || 'Unassigned'}</span>
                        </div>
                      </div>

                      {/* Outbound Quick Dial Trigger */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate('/email-hosting', { state: { dialLead: lead } }); // Route temporarily or via search? Wait, dialer route is /email-hosting? No, we will add dialer route!
                          // Let's route to /email-hosting or we can add a proper path /outbound-dialer!
                          navigate('/outbound-dialer', { state: { dialLead: lead } });
                        }}
                        className="absolute right-3 top-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 p-1.5 rounded-lg border border-indigo-100 transition-all cursor-pointer opacity-0 group-hover:opacity-100 lg:opacity-100"
                        title="Call with Dialer"
                      >
                        <Phone className="h-3 w-3" />
                      </button>
                    </div>
                  ))}

                  {columnLeads.length === 0 && (
                    <div className="h-28 border border-dashed border-slate-200 rounded-xl flex items-center justify-center text-center text-slate-400 text-xs p-4">
                      Drag leads here to update
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Lead Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center z-50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
            <div className="bg-slate-900 text-white p-5 flex justify-between items-center border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-indigo-400" />
                <h3 className="text-base font-bold">Create New Outbound Lead</h3>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="p-6 space-y-4 overflow-y-auto max-h-[500px]">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Contact Name *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. John Doe"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Company *</label>
                  <input
                    type="text"
                    required
                    value={formCompany}
                    onChange={(e) => setFormCompany(e.target.value)}
                    placeholder="e.g. Cyberdyne Systems"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="e.g. name@company.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="e.g. +1 (555) 012-3456"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Est. Deal Value ($)</label>
                  <input
                    type="number"
                    value={formValue}
                    onChange={(e) => setFormValue(Number(e.target.value))}
                    min="0"
                    placeholder="1000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Lead Source</label>
                  <select
                    value={formSource}
                    onChange={(e) => setFormSource(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Website Form">Website Form</option>
                    <option value="Direct Referral">Direct Referral</option>
                    <option value="Enterprise Request">Enterprise Request</option>
                    <option value="Cold Outreach">Cold Outreach</option>
                    <option value="Ad Campaign">Ad Campaign</option>
                    <option value="Web Search">Web Search</option>
                    <option value="Inbound Request">Inbound Request</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Assigned Agent</label>
                <select
                  value={formAgentId}
                  onChange={(e) => setFormAgentId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Unassigned</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.designation})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Initial Requirements / Notes</label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Describe deal details, inquiries, or current requirements..."
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button 
                  type="button" 
                  onClick={() => setIsAddModalOpen(false)} 
                  variant="secondary"
                  className="rounded-xl px-4 py-2 cursor-pointer text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  variant="primary"
                  className="rounded-xl px-5 py-2 cursor-pointer text-xs font-semibold shadow-md shadow-indigo-600/10"
                >
                  Create Lead
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lead Detail / Edit Sidebar Modal */}
      {selectedLead && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-end z-50 p-0 backdrop-blur-xs">
          <div className="bg-white h-screen w-full max-w-md shadow-2xl border-l border-slate-100 flex flex-col animate-slide-in relative">
            
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-5 flex justify-between items-center border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-bold truncate max-w-[200px]">{selectedLead.name}</h3>
                  <p className="text-[10px] text-slate-400 font-medium">{selectedLead.company}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedLead(null)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Core Actions */}
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    setSelectedLead(null);
                    navigate('/outbound-dialer', { state: { dialLead: selectedLead } });
                  }}
                  variant="success"
                  className="flex-1 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/15 cursor-pointer"
                >
                  <Phone className="h-4 w-4" />
                  <span>Launch Outbound Call</span>
                </Button>
                <Button
                  onClick={() => handleDeleteLead(selectedLead.id)}
                  variant="danger"
                  className="px-3.5 py-2.5 rounded-xl flex items-center justify-center cursor-pointer border border-rose-100 hover:bg-rose-100"
                  title="Delete Lead"
                >
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>

              {/* Status & Value Card */}
              <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 space-y-3.5">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pipeline Stage</span>
                  <select
                    value={selectedLead.status}
                    onChange={(e) => handleUpdateLeadStatus(selectedLead.id, e.target.value as Lead['status'])}
                    className="bg-white border border-slate-200 text-slate-700 text-xs py-1.5 px-2.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
                  >
                    <option value="new">New Lead</option>
                    <option value="contacted">Contacted</option>
                    <option value="in_progress">In Progress</option>
                    <option value="qualified">Qualified</option>
                    <option value="won">Won (Deal Closed)</option>
                    <option value="lost">Lost (Deal Terminated)</option>
                  </select>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-slate-200/80">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Deal Value</span>
                  <div className="flex items-center text-sm font-bold text-slate-800">
                    <span className="text-slate-400 text-xs mr-0.5">$</span>
                    <input
                      type="number"
                      value={selectedLead.value}
                      onChange={(e) => {
                        const updated = { ...selectedLead, value: Number(e.target.value) };
                        saveLead(updated);
                        setLeads(prev => prev.map(l => l.id === selectedLead.id ? updated : l));
                        setSelectedLead(updated);
                      }}
                      className="w-20 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-500 focus:outline-none text-right font-mono px-1 font-bold"
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-slate-200/80">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Assigned Agent</span>
                  <select
                    value={selectedLead.assignedAgentId || ''}
                    onChange={(e) => handleAssignAgent(selectedLead.id, e.target.value)}
                    className="bg-white border border-slate-200 text-slate-700 text-xs py-1.5 px-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 max-w-[180px]"
                  >
                    <option value="">Unassigned</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.firstName} {emp.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* General Contact Info */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <UserPlus className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Contact Coordinates</span>
                </h4>
                <div className="bg-white border border-slate-100 rounded-xl p-3.5 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5 text-slate-400" /> Email
                    </span>
                    <a href={`mailto:${selectedLead.email}`} className="text-indigo-600 hover:underline font-medium">
                      {selectedLead.email || 'None provided'}
                    </a>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 text-slate-400" /> Phone
                    </span>
                    <a href={`tel:${selectedLead.phone}`} className="text-slate-700 hover:underline font-mono font-semibold">
                      {selectedLead.phone}
                    </a>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                    <span className="text-slate-400 flex items-center gap-1">
                      <TrendingUp className="h-3.5 w-3.5 text-slate-400" /> Lead Source
                    </span>
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium text-[10px]">
                      {selectedLead.source}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" /> Added On
                    </span>
                    <span className="text-slate-600 font-mono text-[10.5px]">
                      {new Date(selectedLead.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Requirement Notes */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5 text-indigo-400" />
                  <span>Call Logs & Requirement Notes</span>
                </h4>
                <textarea
                  value={selectedLead.notes}
                  onChange={(e) => {
                    const updated = { ...selectedLead, notes: e.target.value };
                    saveLead(updated);
                    setLeads(prev => prev.map(l => l.id === selectedLead.id ? updated : l));
                    setSelectedLead(updated);
                  }}
                  rows={7}
                  className="w-full px-3 py-3 bg-slate-50 border border-slate-250 rounded-xl text-xs text-slate-600 leading-relaxed font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white transition-all"
                  placeholder="Log specific details, custom requests, dial responses..."
                />
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
};
