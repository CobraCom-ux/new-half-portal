import { Lead, Campaign, CallLog } from '../types';
import { isFirebaseEnabled, db } from '../firebase/config';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  getDoc 
} from 'firebase/firestore';

const LEADS_COL = 'leads';
const CAMPAIGNS_COL = 'campaigns';
const CALLLOGS_COL = 'calllogs';

const INITIAL_LEADS: Lead[] = [
  {
    id: 'lead-1',
    name: 'Sarah Connor',
    company: 'Cyberdyne Systems',
    email: 'sconnor@cyberdyne.io',
    phone: '+1 (555) 987-6543',
    status: 'contacted',
    value: 4500,
    assignedAgentId: 'emp-1',
    assignedAgentName: 'Muhammad Ali',
    notes: 'Interested in cloud network security for automated defense frameworks.',
    source: 'Website Form',
    createdAt: '2026-07-10T10:00:00Z',
    lastCalled: '2026-07-15T14:30:00Z'
  },
  {
    id: 'lead-2',
    name: 'Bruce Wayne',
    company: 'Wayne Enterprises',
    email: 'bwayne@waynecorp.com',
    phone: '+1 (555) 777-8888',
    status: 'in_progress',
    value: 15000,
    assignedAgentId: 'superadmin-emp-id',
    assignedAgentName: 'Zulqarnain Akram',
    notes: 'Inquired about biometric workforce calendars and advanced security auditing software.',
    source: 'Direct Referral',
    createdAt: '2026-07-12T09:15:00Z',
    lastCalled: '2026-07-16T11:00:00Z'
  },
  {
    id: 'lead-3',
    name: 'Tony Stark',
    company: 'Stark Industries',
    email: 'tstark@stark.com',
    phone: '+1 (555) 300-3000',
    status: 'qualified',
    value: 25000,
    assignedAgentId: 'hr-emp-id',
    assignedAgentName: 'Ayesha Khan',
    notes: 'Evaluating automated payroll calculation integrations for off-grid operations.',
    source: 'Enterprise Request',
    createdAt: '2026-07-08T15:20:00Z',
    lastCalled: '2026-07-14T16:45:00Z'
  },
  {
    id: 'lead-4',
    name: 'Peter Parker',
    company: 'Daily Bugle',
    email: 'pparker@dailybugle.com',
    phone: '+1 (555) 222-1111',
    status: 'won',
    value: 800,
    assignedAgentId: 'emp-2',
    assignedAgentName: 'Sara Ahmed',
    notes: 'Signed deal for 5 corporate email accounts with advanced DKIM authentication.',
    source: 'Cold Outreach',
    createdAt: '2026-07-01T11:30:00Z',
    lastCalled: '2026-07-05T09:30:00Z'
  },
  {
    id: 'lead-5',
    name: 'Clark Kent',
    company: 'Daily Planet',
    email: 'ckent@dailyplanet.com',
    phone: '+1 (555) 999-0000',
    status: 'lost',
    value: 3500,
    assignedAgentId: 'emp-3',
    assignedAgentName: 'Bilal Hassan',
    notes: 'Budget constraints prevented corporate-wide rollouts. Might reconsider next fiscal year.',
    source: 'Ad Campaign',
    createdAt: '2026-06-25T14:00:00Z',
    lastCalled: '2026-07-02T13:15:00Z'
  },
  {
    id: 'lead-6',
    name: 'John Doe',
    company: 'Acme Corp',
    email: 'jdoe@acme.com',
    phone: '+1 (555) 123-4567',
    status: 'new',
    value: 1200,
    assignedAgentId: 'emp-1',
    assignedAgentName: 'Muhammad Ali',
    notes: 'Newly generated lead looking for high-capacity outbound dialers for active recruitment.',
    source: 'Web Search',
    createdAt: '2026-07-17T05:00:00Z'
  },
  {
    id: 'lead-7',
    name: 'Diana Prince',
    company: 'Louvre Antiquities',
    email: 'diana@louvre.org',
    phone: '+1 (555) 100-2000',
    status: 'new',
    value: 9500,
    source: 'Inbound Request',
    notes: 'Needs global mail routing server controls and shift calendar systems for local coordinators.',
    createdAt: '2026-07-17T06:10:00Z'
  }
];

const INITIAL_CAMPAIGNS: Campaign[] = [
  {
    id: 'camp-1',
    name: 'Q3 SME Cloud Dialout',
    target: 'Small-to-Medium Tech Businesses',
    status: 'active',
    dials: 450,
    connects: 280,
    conversions: 12,
    budget: 1500,
    revenue: 18000,
    createdAt: '2026-07-01T08:00:00Z'
  },
  {
    id: 'camp-2',
    name: 'Outbound Leads Booster',
    target: 'Enterprise Logistics & Supply Chain',
    status: 'active',
    dials: 120,
    connects: 85,
    conversions: 8,
    budget: 5000,
    revenue: 48000,
    createdAt: '2026-07-05T09:00:00Z'
  },
  {
    id: 'camp-3',
    name: 'Cold Calling Blitz',
    target: 'Retailers & Wholesalers',
    status: 'completed',
    dials: 1200,
    connects: 520,
    conversions: 45,
    budget: 2500,
    revenue: 32000,
    createdAt: '2026-06-15T08:00:00Z'
  }
];

const INITIAL_CALLLOGS: CallLog[] = [
  {
    id: 'log-1',
    leadId: 'lead-1',
    leadName: 'Sarah Connor',
    agentId: 'emp-1',
    agentName: 'Muhammad Ali',
    duration: 145,
    notes: 'Had a long discussion on email routing. Requested a demo of corporate mail features next Tuesday.',
    outcome: 'answered',
    timestamp: '2026-07-15T14:30:00Z'
  },
  {
    id: 'log-2',
    leadId: 'lead-2',
    leadName: 'Bruce Wayne',
    agentId: 'superadmin-emp-id',
    agentName: 'Zulqarnain Akram',
    duration: 340,
    notes: 'Exhibited deep interest in payroll security logs. Deal moved to In Progress.',
    outcome: 'answered',
    timestamp: '2026-07-16T11:00:00Z'
  },
  {
    id: 'log-3',
    leadId: 'lead-3',
    leadName: 'Tony Stark',
    agentId: 'hr-emp-id',
    agentName: 'Ayesha Khan',
    duration: 12,
    notes: 'Wrong extension. Transferred to Stark labs directly.',
    outcome: 'wrong_number',
    timestamp: '2026-07-14T16:45:00Z'
  }
];

// Helper to load LocalStorage Data
function getLocalData<T>(key: string, defaults: T[]): T[] {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(defaults));
    return defaults;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    localStorage.setItem(key, JSON.stringify(defaults));
    return defaults;
  }
}

function saveLocalData<T>(key: string, list: T[]) {
  localStorage.setItem(key, JSON.stringify(list));
}

// Leads Services
export async function getAllLeads(): Promise<Lead[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, LEADS_COL);
      const snap = await getDocs(colRef);
      if (snap.empty) {
        for (const l of INITIAL_LEADS) {
          await setDoc(doc(db, LEADS_COL, l.id), l);
        }
        return INITIAL_LEADS;
      }
      return snap.docs.map(doc => doc.data() as Lead);
    } catch (e) {
      console.warn('Firebase error for leads, fallback to local:', e);
      return getLocalData<Lead>(LEADS_COL, INITIAL_LEADS);
    }
  } else {
    return getLocalData<Lead>(LEADS_COL, INITIAL_LEADS);
  }
}

export async function saveLead(lead: Lead): Promise<Lead> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, LEADS_COL, lead.id), lead);
      return lead;
    } catch (e) {
      console.error('Firebase error saving lead:', e);
    }
  }
  const leads = getLocalData<Lead>(LEADS_COL, INITIAL_LEADS);
  const idx = leads.findIndex(l => l.id === lead.id);
  if (idx > -1) {
    leads[idx] = lead;
  } else {
    leads.push(lead);
  }
  saveLocalData<Lead>(LEADS_COL, leads);
  return lead;
}

export async function deleteLead(id: string): Promise<void> {
  if (isFirebaseEnabled && db) {
    try {
      await deleteDoc(doc(db, LEADS_COL, id));
      return;
    } catch (e) {
      console.error('Firebase error deleting lead:', e);
    }
  }
  const leads = getLocalData<Lead>(LEADS_COL, INITIAL_LEADS);
  const filtered = leads.filter(l => l.id !== id);
  saveLocalData<Lead>(LEADS_COL, filtered);
}

// Campaigns Services
export async function getAllCampaigns(): Promise<Campaign[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, CAMPAIGNS_COL);
      const snap = await getDocs(colRef);
      if (snap.empty) {
        for (const c of INITIAL_CAMPAIGNS) {
          await setDoc(doc(db, CAMPAIGNS_COL, c.id), c);
        }
        return INITIAL_CAMPAIGNS;
      }
      return snap.docs.map(doc => doc.data() as Campaign);
    } catch (e) {
      return getLocalData<Campaign>(CAMPAIGNS_COL, INITIAL_CAMPAIGNS);
    }
  } else {
    return getLocalData<Campaign>(CAMPAIGNS_COL, INITIAL_CAMPAIGNS);
  }
}

export async function saveCampaign(campaign: Campaign): Promise<Campaign> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, CAMPAIGNS_COL, campaign.id), campaign);
      return campaign;
    } catch (e) {
      console.error(e);
    }
  }
  const campaigns = getLocalData<Campaign>(CAMPAIGNS_COL, INITIAL_CAMPAIGNS);
  const idx = campaigns.findIndex(c => c.id === campaign.id);
  if (idx > -1) {
    campaigns[idx] = campaign;
  } else {
    campaigns.push(campaign);
  }
  saveLocalData<Campaign>(CAMPAIGNS_COL, campaigns);
  return campaign;
}

// Call Logs Services
export async function getAllCallLogs(): Promise<CallLog[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, CALLLOGS_COL);
      const snap = await getDocs(colRef);
      if (snap.empty) {
        for (const l of INITIAL_CALLLOGS) {
          await setDoc(doc(db, CALLLOGS_COL, l.id), l);
        }
        return INITIAL_CALLLOGS;
      }
      return snap.docs.map(doc => doc.data() as CallLog);
    } catch (e) {
      return getLocalData<CallLog>(CALLLOGS_COL, INITIAL_CALLLOGS);
    }
  } else {
    return getLocalData<CallLog>(CALLLOGS_COL, INITIAL_CALLLOGS);
  }
}

export async function saveCallLog(callLog: CallLog): Promise<CallLog> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, CALLLOGS_COL, callLog.id), callLog);
      return callLog;
    } catch (e) {
      console.error(e);
    }
  }
  const calllogs = getLocalData<CallLog>(CALLLOGS_COL, INITIAL_CALLLOGS);
  calllogs.push(callLog);
  saveLocalData<CallLog>(CALLLOGS_COL, calllogs);

  // Update lead lastCalled and status if needed
  try {
    const leads = getLocalData<Lead>(LEADS_COL, INITIAL_LEADS);
    const matchedLead = leads.find(l => l.id === callLog.leadId);
    if (matchedLead) {
      matchedLead.lastCalled = callLog.timestamp;
      if (matchedLead.status === 'new') {
        matchedLead.status = 'contacted';
      }
      // append lead notes with the latest call outcome
      matchedLead.notes = `${matchedLead.notes}\n[Call ${new Date(callLog.timestamp).toLocaleDateString()} - ${callLog.outcome}]: ${callLog.notes}`;
      await saveLead(matchedLead);
    }
  } catch (e) {
    console.error('Failed to update lead associated with call:', e);
  }

  // Update campaign dials if there is an active campaign
  try {
    const campaigns = getLocalData<Campaign>(CAMPAIGNS_COL, INITIAL_CAMPAIGNS);
    if (campaigns.length > 0) {
      const active = campaigns.find(c => c.status === 'active');
      if (active) {
        active.dials += 1;
        if (callLog.outcome === 'answered') {
          active.connects += 1;
        }
        await saveCampaign(active);
      }
    }
  } catch (e) {
    console.error('Failed to update active campaign metrics:', e);
  }

  return callLog;
}
