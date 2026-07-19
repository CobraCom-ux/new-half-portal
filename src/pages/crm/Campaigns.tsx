import React, { useState, useEffect } from 'react';
import { Campaign, CallLog } from '../../types';
import { getAllCampaigns, saveCampaign, getAllCallLogs } from '../../services/crmService';
import { Button } from '../../components/common/Button';
import { 
  Megaphone, 
  Plus, 
  TrendingUp, 
  DollarSign, 
  Phone, 
  CheckCircle, 
  Percent, 
  BarChart3, 
  Award, 
  Play, 
  Pause, 
  X,
  Clock,
  Briefcase
} from 'lucide-react';

export const Campaigns: React.FC = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newCampName, setNewCampName] = useState('');
  const [newCampTarget, setNewCampTarget] = useState('');
  const [newCampBudget, setNewCampBudget] = useState(1500);

  useEffect(() => {
    async function loadData() {
      try {
        const [camps, logs] = await Promise.all([getAllCampaigns(), getAllCallLogs()]);
        setCampaigns(camps);
        setCallLogs(logs);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampName || !newCampTarget) {
      alert('Campaign Name and Target Audience are required.');
      return;
    }

    const newCamp: Campaign = {
      id: `camp-${Date.now()}`,
      name: newCampName,
      target: newCampTarget,
      status: 'active',
      dials: 0,
      connects: 0,
      conversions: 0,
      budget: Number(newCampBudget),
      revenue: 0,
      createdAt: new Date().toISOString()
    };

    try {
      const saved = await saveCampaign(newCamp);
      setCampaigns(prev => [saved, ...prev]);
      setIsAddModalOpen(false);
      // Reset
      setNewCampName('');
      setNewCampTarget('');
      setNewCampBudget(1500);
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleCampaignStatus = async (id: string) => {
    const matched = campaigns.find(c => c.id === id);
    if (!matched) return;

    const newStatus: Campaign['status'] = matched.status === 'active' ? 'paused' : 'active';
    const updated = { ...matched, status: newStatus };

    try {
      await saveCampaign(updated);
      setCampaigns(prev => prev.map(c => c.id === id ? updated : c));
    } catch (e) {
      console.error(e);
    }
  };

  // Aggregated Stats
  const totalDials = campaigns.reduce((sum, c) => sum + c.dials, 0);
  const totalConnects = campaigns.reduce((sum, c) => sum + c.connects, 0);
  const totalConversions = campaigns.reduce((sum, c) => sum + c.conversions, 0);
  const totalBudget = campaigns.reduce((sum, c) => sum + c.budget, 0);
  const totalRevenue = campaigns.reduce((sum, c) => sum + c.revenue, 0);
  const avgConnectRate = totalDials ? Math.round((totalConnects / totalDials) * 100) : 0;
  const avgConvRate = totalConnects ? Math.round((totalConversions / totalConnects) * 100) : 0;

  // Leaderboard Calculation
  const agentStatsMap: Record<string, { name: string; dials: number; connects: number }> = {};
  callLogs.forEach(log => {
    const key = log.agentId;
    if (!agentStatsMap[key]) {
      agentStatsMap[key] = { name: log.agentName, dials: 0, connects: 0 };
    }
    agentStatsMap[key].dials += 1;
    if (log.outcome === 'answered') {
      agentStatsMap[key].connects += 1;
    }
  });

  const leaderBoard = Object.values(agentStatsMap).sort((a, b) => b.dials - a.dials);

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 text-white p-6 rounded-2xl border border-slate-800">
        <div>
          <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold tracking-wider uppercase rounded-full border border-indigo-500/20">
            Campaign Analytics
          </span>
          <h1 className="text-2xl font-bold tracking-tight mt-2">Marketing & Outbound Call Campaigns</h1>
          <p className="text-slate-400 text-xs mt-1">
            Establish outbound target profiles, monitor connection yields, and evaluate campaign conversion ROIs.
          </p>
        </div>
        <Button 
          onClick={() => setIsAddModalOpen(true)}
          variant="primary" 
          className="rounded-xl flex items-center gap-1.5 px-4 py-2.5 font-semibold text-xs shadow-lg shadow-indigo-600/20 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Launch New Campaign</span>
        </Button>
      </div>

      {/* KPI Overviews Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Outbound Dial Attempts */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Total Outbound Dials</p>
            <h3 className="text-2xl font-bold text-slate-950 mt-1">{totalDials.toLocaleString()}</h3>
            <p className="text-[10px] text-slate-500 mt-1 font-medium">Accumulated across lists</p>
          </div>
          <div className="bg-blue-50 text-blue-600 p-3 rounded-xl">
            <Phone className="h-5 w-5" />
          </div>
        </div>

        {/* Live Line Answer Yield */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Answer Rate (Avg)</p>
            <h3 className="text-2xl font-bold text-slate-950 mt-1">{avgConnectRate}%</h3>
            <p className="text-[10px] text-emerald-600 mt-1 font-semibold flex items-center gap-0.5">
              <span>{totalConnects} total connects</span>
            </p>
          </div>
          <div className="bg-purple-50 text-purple-600 p-3 rounded-xl">
            <Percent className="h-5 w-5" />
          </div>
        </div>

        {/* Closed Conversions */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Deals Converted</p>
            <h3 className="text-2xl font-bold text-slate-950 mt-1">{totalConversions}</h3>
            <p className="text-[10px] text-indigo-600 mt-1 font-medium">Conversion Yield: {avgConvRate}%</p>
          </div>
          <div className="bg-emerald-50 text-emerald-600 p-3 rounded-xl">
            <CheckCircle className="h-5 w-5" />
          </div>
        </div>

        {/* Estimated Pipeline Revenue */}
        <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Est. Pipeline Revenue</p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1 font-mono">${totalRevenue.toLocaleString()}</h3>
            <p className="text-[10px] text-slate-500 mt-1 font-medium">Total Cost: ${totalBudget.toLocaleString()}</p>
          </div>
          <div className="bg-amber-50 text-amber-600 p-3 rounded-xl">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main Campaign Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Campaign Table (Left 2 columns) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-indigo-500" />
              <h3 className="text-sm font-bold text-slate-800">Operational Campaign Performance</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3">Campaign / Target</th>
                    <th className="px-5 py-3 text-center">Status</th>
                    <th className="px-5 py-3 text-center">Attempts / Connects</th>
                    <th className="px-5 py-3 text-center">Conversions</th>
                    <th className="px-5 py-3 text-right">Budget / Revenue</th>
                    <th className="px-5 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {campaigns.map((camp) => {
                    const connPercent = camp.dials ? Math.round((camp.connects / camp.dials) * 100) : 0;
                    return (
                      <tr key={camp.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-4">
                          <h4 className="font-bold text-slate-800">{camp.name}</h4>
                          <p className="text-[10px] text-slate-400 font-medium mt-0.5">{camp.target}</p>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className={`px-2 py-0.5 text-[9.5px] font-bold uppercase rounded-md border ${
                            camp.status === 'active' 
                              ? 'bg-emerald-50 border-emerald-100 text-emerald-600' 
                              : camp.status === 'paused'
                              ? 'bg-amber-50 border-amber-100 text-amber-500'
                              : 'bg-slate-150 border-slate-200 text-slate-500'
                          }`}>
                            {camp.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <p className="font-semibold text-slate-700 font-mono">{camp.dials} <span className="text-slate-400 font-normal">attempts</span></p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">{camp.connects} connects ({connPercent}%)</p>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <p className="font-bold text-slate-800 font-mono">{camp.conversions}</p>
                          <div className="w-16 bg-slate-100 h-1 rounded-full mx-auto mt-1.5 overflow-hidden">
                            <div 
                              style={{ width: `${Math.min(100, (camp.conversions / (camp.connects || 1)) * 100)}%` }}
                              className="bg-indigo-600 h-full"
                            />
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <p className="font-bold text-slate-800 font-mono">${camp.revenue.toLocaleString()}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">Budget: ${camp.budget.toLocaleString()}</p>
                        </td>
                        <td className="px-5 py-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleCampaignStatus(camp.id)}
                            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                              camp.status === 'active'
                                ? 'bg-amber-50 hover:bg-amber-100 border-amber-100 text-amber-600'
                                : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-100 text-emerald-600'
                            }`}
                            title={camp.status === 'active' ? 'Pause Campaign' : 'Resume Campaign'}
                          >
                            {camp.status === 'active' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Agent Leaderboard (Right 1 column) */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center gap-2">
              <Award className="h-5 w-5 text-indigo-500" />
              <h3 className="text-sm font-bold text-slate-800">Agent Outreach Leaderboard</h3>
            </div>

            <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
              {leaderBoard.map((agent, i) => {
                const conPercent = agent.dials ? Math.round((agent.connects / agent.dials) * 100) : 0;
                return (
                  <div key={agent.name} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="h-9 w-9 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center font-bold text-slate-700 uppercase">
                          {agent.name.charAt(0)}
                        </div>
                        {i === 0 && (
                          <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white rounded-full p-0.5 text-[8px] font-bold">
                            👑
                          </span>
                        )}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">{agent.name}</h4>
                        <p className="text-[10px] text-slate-400 font-medium">{agent.connects} connects ({conPercent}%)</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-800 font-mono">{agent.dials}</p>
                      <p className="text-[9.5px] text-slate-400 uppercase tracking-wide">Dials Out</p>
                    </div>
                  </div>
                );
              })}

              {leaderBoard.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No dials recorded from remote agents.
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Add Campaign Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center z-50 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden flex flex-col">
            <div className="bg-slate-900 text-white p-5 flex justify-between items-center border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-indigo-400" />
                <h3 className="text-base font-bold">Establish Outbound Campaign</h3>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Campaign Name *</label>
                <input
                  type="text"
                  required
                  value={newCampName}
                  onChange={(e) => setNewCampName(e.target.value)}
                  placeholder="e.g. Q3 Healthcare Leads Dialout"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Target Audience *</label>
                <input
                  type="text"
                  required
                  value={newCampTarget}
                  onChange={(e) => setNewCampTarget(e.target.value)}
                  placeholder="e.g. Clinic & Medical Facility Administrators"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Allocated Budget ($)</label>
                <input
                  type="number"
                  value={newCampBudget}
                  onChange={(e) => setNewCampBudget(Number(e.target.value))}
                  min="1"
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
                  Launch Campaign
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
