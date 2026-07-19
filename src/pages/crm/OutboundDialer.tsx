import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Lead, CallLog } from '../../types';
import { getAllLeads, saveCallLog, getAllCallLogs } from '../../services/crmService';
import { Button } from '../../components/common/Button';
import { 
  Phone, 
  PhoneOff, 
  Play, 
  Volume2, 
  VolumeX, 
  Mic, 
  MicOff, 
  FileText, 
  CheckCircle, 
  Clock, 
  User, 
  History, 
  Briefcase, 
  BookOpen, 
  Hash, 
  X,
  AlertCircle,
  HelpCircle,
  Sparkles
} from 'lucide-react';

export const OutboundDialer: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Load state passed from Pipeline if any
  const routeState = location.state as { dialLead?: Lead } | null;

  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [callLogs, setCallLogs] = useState<CallLog[]>([]);

  // Call state: 'idle' | 'dialing' | 'active' | 'ended' | 'wrapup'
  const [callState, setCallState] = useState<'idle' | 'dialing' | 'active' | 'ended' | 'wrapup'>('idle');
  const [callDuration, setCallDuration] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Audio/Control simulator states
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);

  // Wrap up states
  const [callOutcome, setCallOutcome] = useState<'answered' | 'no_answer' | 'busy' | 'wrong_number' | 'voicemail' | 'callback'>('answered');
  const [callNotes, setCallNotes] = useState('');

  // Loaded pitch scripts helper
  const [activeScript, setActiveScript] = useState('Select a lead or dial a number to load script protocols.');

  useEffect(() => {
    async function loadData() {
      try {
        const [l, logs] = await Promise.all([getAllLeads(), getAllCallLogs()]);
        setLeads(l);
        // Sort logs desc
        setCallLogs(logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));

        if (routeState?.dialLead) {
          const lMatch = l.find(lead => lead.id === routeState.dialLead?.id);
          if (lMatch) {
            handleSelectLead(lMatch);
          } else {
            handleSelectLead(routeState.dialLead);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadData();
  }, [routeState]);

  // Timer effect
  useEffect(() => {
    if (callState === 'active') {
      setCallDuration(0);
      timerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callState]);

  const handleSelectLead = (lead: Lead | null) => {
    setSelectedLead(lead);
    if (lead) {
      setPhoneNumber(lead.phone);
      // Generate dynamically custom cold call sales pitch script
      let pitch = `Hello, is this ${lead.name} from ${lead.company}? \n\nMy name is ${user?.displayName || 'an associate'} calling from Workforce Sales CRM.\n\n`;
      if (lead.status === 'new') {
        pitch += `We received your inquiry regarding our advanced CRM and outbound dialing software. I would love to ask, how are your remote sales agents currently logging customer activities? Our platform provides seamless shift tracking and built-in corporate cPanel routing, which directly boosts lead-conversion rates by over 42%.`;
      } else if (lead.status === 'contacted' || lead.status === 'in_progress') {
        pitch += `I am following up on our previous discussion about integrating attendance clocks and custom payroll reports for ${lead.company}. I want to confirm if you received our technical breakdown, and what your timeline is for getting your agents set up.`;
      } else {
        pitch += `I wanted to reach out to review your service satisfaction. Our engineering team recently rolled out the secure audit log panel to monitor critical permissions in real-time.`;
      }
      setActiveScript(pitch);
    } else {
      setPhoneNumber('');
      setActiveScript('General Cold Pitch Script:\n\nHello, my name is ' + (user?.displayName || 'an associate') + ' from Workforce Connect. We build integrated CRM software, custom corporate mail relays, and payroll engines. Are you currently looking to streamline your workforce operations and secure client data?');
    }
  };

  const handleDialNumber = () => {
    if (!phoneNumber) return;
    setCallState('dialing');
    
    // Simulate connection delay
    setTimeout(() => {
      setCallState('active');
    }, 2500);
  };

  const handleEndCall = () => {
    setCallState('wrapup');
    setCallNotes('');
  };

  const handleSaveWrapup = async () => {
    if (!user) return;
    
    const newLog: CallLog = {
      id: `calllog-${Date.now()}`,
      leadId: selectedLead?.id || 'manual-dial',
      leadName: selectedLead?.name || 'Manual External Number',
      agentId: user.employeeId || 'unbound-user',
      agentName: user.displayName,
      duration: callDuration,
      notes: callNotes || 'No notes added.',
      outcome: callOutcome,
      timestamp: new Date().toISOString()
    };

    try {
      const saved = await saveCallLog(newLog);
      setCallLogs(prev => [saved, ...prev]);
      setCallState('idle');
      setPhoneNumber('');
      setSelectedLead(null);
      setCallDuration(0);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDialpadPress = (val: string) => {
    if (callState === 'idle') {
      setPhoneNumber(prev => prev + val);
    }
  };

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Page header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 text-white p-6 rounded-2xl border border-slate-800">
        <div>
          <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold tracking-wider uppercase rounded-full border border-indigo-500/20">
            Voice Center
          </span>
          <h1 className="text-2xl font-bold tracking-tight mt-2">Remote Agent Outbound Dialer</h1>
          <p className="text-slate-400 text-xs mt-1">
            Built-in virtual dialpad. Perform sales outreach and capture phone call metrics automatically.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => navigate('/')}
            variant="secondary"
            className="rounded-xl text-slate-300 border border-slate-800 hover:bg-slate-800 hover:text-white px-4 py-2.5 text-xs font-semibold cursor-pointer"
          >
            Workforce Portal
          </Button>
          <Button
            onClick={() => navigate('/employees')}
            variant="secondary"
            className="rounded-xl text-slate-300 border border-slate-800 hover:bg-slate-800 hover:text-white px-4 py-2.5 text-xs font-semibold cursor-pointer"
          >
            Leads Pipeline
          </Button>
        </div>
      </div>

      {/* Main Grid: Left dialer controls, Right Script & Call Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Virtual Dialpad & Call State Controller */}
        <div className="lg:col-span-1 space-y-6">
          
          <div className="bg-slate-950 border border-slate-850/80 rounded-2xl p-6 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[580px]">
            {/* Ambient overlay */}
            <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none" />

            {/* Top Display Area */}
            <div className="relative z-10 space-y-4">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-semibold uppercase tracking-wider">SIP Terminal Status</span>
                <span className="flex items-center gap-1.5 font-bold text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>REG-ACTIVE</span>
                </span>
              </div>

              {/* Lead Selector Dropdown */}
              {callState === 'idle' && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Load Target Lead</label>
                  <select
                    value={selectedLead?.id || ''}
                    onChange={(e) => {
                      const matched = leads.find(l => l.id === e.target.value);
                      handleSelectLead(matched || null);
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                  >
                    <option value="">-- Manual External Outbound Dial --</option>
                    {leads.filter(l => l.status !== 'won' && l.status !== 'lost').map(lead => (
                      <option key={lead.id} value={lead.id}>
                        {lead.name} ({lead.company}) • {lead.phone}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Call Info Banner */}
              {selectedLead && (
                <div className="bg-slate-900/80 border border-slate-850 p-3 rounded-xl flex items-center justify-between">
                  <div className="truncate pr-2">
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wide">Connected Lead</p>
                    <p className="text-xs font-semibold text-white truncate">{selectedLead.name}</p>
                    <p className="text-[10px] text-indigo-400 truncate font-medium">{selectedLead.company}</p>
                  </div>
                  <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-md border border-indigo-500/20 font-bold font-mono">
                    ${selectedLead.value}
                  </span>
                </div>
              )}

              {/* Live Dialed Input Field / Call State Window */}
              <div className="bg-slate-900 border border-slate-850 rounded-2xl p-4 text-center space-y-2 min-h-[110px] flex flex-col justify-center">
                {callState === 'idle' && (
                  <div className="relative">
                    <input
                      type="text"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Enter telephone number..."
                      className="w-full bg-transparent text-center text-xl font-bold font-mono text-white tracking-widest placeholder-slate-700 border-none outline-none focus:ring-0"
                    />
                    {phoneNumber && (
                      <button 
                        type="button" 
                        onClick={() => setPhoneNumber('')}
                        className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-1 rounded-lg"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}

                {callState === 'dialing' && (
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest animate-pulse">Dialing Connection...</p>
                    <p className="text-lg font-bold font-mono text-white tracking-wider">{phoneNumber}</p>
                    <div className="flex gap-1 justify-center py-2">
                      <div className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                )}

                {callState === 'active' && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
                      <p className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Call In Progress</p>
                    </div>
                    <p className="text-xl font-bold font-mono text-white tracking-wider">{phoneNumber}</p>
                    <p className="text-sm text-slate-400 font-mono font-bold mt-1">{formatTimer(callDuration)}</p>
                    
                    {/* Interactive Animated Waveform */}
                    <div className="flex items-center justify-center gap-0.5 h-6 py-1">
                      {[1,2,3,4,5,6,7,8,7,6,5,4,3,2,1].map((val, i) => (
                        <span 
                          key={i} 
                          style={{ 
                            height: `${Math.max(4, Math.sin((callDuration * 10 + i) * 0.5) * 16 + 10)}px`,
                            transition: 'height 0.15s ease' 
                          }}
                          className="w-0.5 bg-emerald-500/70 rounded-full" 
                        />
                      ))}
                    </div>
                  </div>
                )}

                {callState === 'wrapup' && (
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-amber-400 uppercase tracking-wider">Awaiting Call Disposition</p>
                    <p className="text-sm font-semibold text-white">Select outcome & write wrapup logs</p>
                    <p className="text-[10.5px] text-slate-500">Call Duration: {formatTimer(callDuration)}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Dialer Middle Area: Interactive Pad OR Wrap-up Forms */}
            <div className="relative z-10 py-6">
              
              {callState === 'idle' && (
                <div className="grid grid-cols-3 gap-3.5 max-w-[280px] mx-auto">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((btn) => (
                    <button
                      key={btn}
                      type="button"
                      onClick={() => handleDialpadPress(btn)}
                      className="h-12 w-12 rounded-full bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white font-mono font-bold border border-slate-850 flex items-center justify-center text-sm transition-all shadow-sm active:scale-95 cursor-pointer"
                    >
                      {btn}
                    </button>
                  ))}
                </div>
              )}

              {callState === 'active' && (
                <div className="flex justify-center gap-4 py-8">
                  <button
                    type="button"
                    onClick={() => setIsMuted(!isMuted)}
                    className={`p-3.5 rounded-full border transition-all cursor-pointer ${
                      isMuted 
                        ? 'bg-rose-500/20 border-rose-500/30 text-rose-400 hover:bg-rose-500/30' 
                        : 'bg-slate-900 border-slate-850 text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                    title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
                  >
                    {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSpeakerOn(!isSpeakerOn)}
                    className={`p-3.5 rounded-full border transition-all cursor-pointer ${
                      !isSpeakerOn 
                        ? 'bg-slate-900 border-rose-500/20 text-rose-400 hover:bg-slate-800' 
                        : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 hover:text-white'
                    }`}
                    title="Toggle Speaker"
                  >
                    {isSpeakerOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
                  </button>
                </div>
              )}

              {callState === 'dialing' && (
                <div className="flex items-center justify-center py-10">
                  <div className="relative flex items-center justify-center">
                    <div className="absolute h-16 w-16 bg-indigo-500/10 rounded-full animate-ping" />
                    <div className="absolute h-24 w-24 bg-indigo-500/5 rounded-full animate-ping" style={{ animationDelay: '500ms' }} />
                    <div className="bg-slate-900 p-5 rounded-full border border-slate-800 text-indigo-400">
                      <Volume2 className="h-6 w-6 animate-pulse" />
                    </div>
                  </div>
                </div>
              )}

              {callState === 'wrapup' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Call Disposition *</label>
                    <select
                      value={callOutcome}
                      onChange={(e) => setCallOutcome(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer font-semibold"
                    >
                      <option value="answered">Answered & Discussed</option>
                      <option value="callback">Awaiting Callback Scheduled</option>
                      <option value="no_answer">No Answer / Rang Out</option>
                      <option value="voicemail">Left Voicemail Pitch</option>
                      <option value="busy">Busy / Engaged Signal</option>
                      <option value="wrong_number">Wrong Number / Invalid</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Conversation / Call Notes</label>
                    <textarea
                      value={callNotes}
                      onChange={(e) => setCallNotes(e.target.value)}
                      placeholder="Log call summary, client feedback, scheduling requirements, objection notes..."
                      rows={4}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Actions Row */}
            <div className="relative z-10 pt-4 border-t border-slate-850 flex gap-2">
              {callState === 'idle' && (
                <button
                  type="button"
                  onClick={handleDialNumber}
                  disabled={!phoneNumber}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-900 disabled:text-slate-700 disabled:border-slate-900 disabled:cursor-not-allowed border border-emerald-500 hover:border-emerald-400 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-emerald-900/10 active:scale-95 cursor-pointer"
                >
                  <Phone className="h-4 w-4" />
                  <span>Connect Call Line</span>
                </button>
              )}

              {(callState === 'dialing' || callState === 'active') && (
                <button
                  type="button"
                  onClick={handleEndCall}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-500 border border-rose-500 hover:border-rose-400 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-rose-900/10 active:scale-95 cursor-pointer"
                >
                  <PhoneOff className="h-4 w-4" />
                  <span>Terminate Call Line</span>
                </button>
              )}

              {callState === 'wrapup' && (
                <button
                  type="button"
                  onClick={handleSaveWrapup}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-500 hover:border-indigo-400 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-indigo-950/20 cursor-pointer"
                >
                  <CheckCircle className="h-4 w-4" />
                  <span>Save Call Disposition</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Columns: Guidelines Scripting & Outbound History logs */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Active Sales Script Protocol */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="bg-indigo-50 text-indigo-600 p-1.5 rounded-lg">
                  <BookOpen className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Dynamic Outbound Pitch Script</h3>
                  <p className="text-[10.5px] text-slate-400 font-medium">Compliance-checked messaging framework</p>
                </div>
              </div>
              <span className="flex items-center gap-1 text-[10px] text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 font-semibold uppercase tracking-wide">
                <Sparkles className="h-3 w-3" /> AI Assisted Pitch
              </span>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-150 rounded-xl">
              <pre className="text-xs text-slate-600 whitespace-pre-wrap font-sans leading-relaxed">
                {activeScript}
              </pre>
            </div>

            <div className="flex items-start gap-2 text-[10.5px] text-slate-500 bg-amber-50/40 border border-amber-200/50 p-3 rounded-lg">
              <AlertCircle className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong className="text-amber-800">Agent Note:</strong> Ensure you document any custom requests directly into the call wrapup logs. If the customer requests not to be dialed, mark the lead status immediately as <span className="font-semibold text-rose-600">Closed Lost</span>.
              </p>
            </div>
          </div>

          {/* Outbound Call Logs History */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-indigo-50 text-indigo-600 p-1.5 rounded-lg">
                  <History className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Outbound Call Log History</h3>
                  <p className="text-[10.5px] text-slate-400 font-medium">Historical records of team telephone activities</p>
                </div>
              </div>
              <span className="text-xs font-mono font-medium text-slate-400">Total logs: {callLogs.length}</span>
            </div>

            <div className="divide-y divide-slate-100 max-h-[310px] overflow-y-auto">
              {callLogs.map((log) => (
                <div key={log.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/50 transition-all">
                  <div className="flex items-start gap-3">
                    <div className="h-8 w-8 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-lg flex items-center justify-center mt-0.5">
                      <Phone className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs font-bold text-slate-800">{log.leadName}</h4>
                        <span className="text-[10px] text-slate-400 font-medium font-mono">• Called by {log.agentName}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed mt-1">{log.notes}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-1 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(log.timestamp).toLocaleString()}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex md:flex-col items-end gap-1.5 shrink-0 justify-between">
                    <span className={`text-[9.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                      log.outcome === 'answered' 
                        ? 'bg-emerald-50 border-emerald-100 text-emerald-600' 
                        : log.outcome === 'callback'
                        ? 'bg-blue-50 border-blue-100 text-blue-600'
                        : 'bg-slate-100 border-slate-200 text-slate-500'
                    }`}>
                      {log.outcome.replace('_', ' ')}
                    </span>
                    <span className="text-[10.5px] font-bold font-mono text-slate-500">
                      Duration: {formatTimer(log.duration)}
                    </span>
                  </div>
                </div>
              ))}

              {callLogs.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No outbound phone activities logged in current session.
                </div>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
