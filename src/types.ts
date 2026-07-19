export type UserRole = 'super_admin' | 'ceo' | 'hr_manager' | 'team_lead' | 'employee' | 'qa' | 'admin' | 'hr' | 'front_desk';

export interface User {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  employeeId?: string;
  photoURL?: string;
}

export interface Employee {
  id: string; // matches document ID and employeeId
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  role: UserRole;
  joiningDate: string;
  salary: number;
  status: 'active' | 'inactive';
  employeeIdCode: string; // e.g. FC-001
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string; // YYYY-MM-DD
  checkIn: string; // HH:MM:SS or ISO
  checkOut?: string;
  status: 'present' | 'absent' | 'late' | 'half-day';
  notes?: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  month: string; // e.g. "July 2026"
  baseSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  status: 'paid' | 'pending';
  paymentDate?: string;
}

export interface SystemSettings {
  companyName: string;
  supportEmail: string;
  currency: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  allowSelfAttendance: boolean;
  }

export interface CandidateInterview {
  id: string;
  name: string;
  fatherName: string;
  contactNumber: string;
  experience: string;
  education: string;
  address: string;
  expectedSalary: number;
  submittedBy: string; // uid or employeeId of creator
  submittedByName: string; // name of creator
  createdAt: string; // ISO string
  status: 'pending' | 'hired' | 'rejected';
  assignedToId?: string;
  assignedToName?: string;
  offerSalary?: number;
  joiningDate?: string;
  designation?: string;
  forwardedToId?: string;
  forwardedToName?: string;
  notes?: string;
}

export interface EmailDomain {
  id: string;
  name: string;
  status: 'active' | 'pending';
  mxRecord: string;
  spfRecord: string;
  dkimRecord: string;
  createdAt: string;
}

export interface EmailAccount {
  id: string;
  email: string;
  username: string;
  domain: string;
  password?: string; // Optional for security, but we keep it plain for cPanel-like edit/view
  quotaMB: number; // -1 for unlimited
  usedBytes: number;
  employeeId?: string;
  suspended: boolean;
  createdAt: string;
}

export interface EmailForwarder {
  id: string;
  source: string; // e.g. info@falco.com
  destination: string; // e.g. external@gmail.com
  createdAt: string;
}

export interface EmailMessage {
  id: string;
  from: string;
  fromName?: string;
  to: string;
  subject: string;
  body: string;
  date: string; // ISO String
  folder: 'inbox' | 'sent' | 'drafts' | 'trash';
  read: boolean;
  sizeBytes: number;
  starred: boolean;
}

export interface MailLog {
  id: string;
  timestamp: string;
  sender: string;
  recipient: string;
  subject: string;
  status: 'delivered' | 'forwarded' | 'failed' | 'rejected';
  sizeBytes: number;
  details?: string;
}

export interface Autoresponder {
  id: string;
  email: string;
  subject: string;
  body: string;
  enabled: boolean;
  createdAt: string;
}

export interface Lead {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  status: 'new' | 'contacted' | 'in_progress' | 'qualified' | 'won' | 'lost';
  value: number;
  assignedAgentId?: string;
  assignedAgentName?: string;
  notes: string;
  source: string;
  lastCalled?: string;
  createdAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  target: string;
  status: 'active' | 'paused' | 'completed';
  dials: number;
  connects: number;
  conversions: number;
  budget: number;
  revenue: number;
  createdAt: string;
}

export interface CallLog {
  id: string;
  leadId: string;
  leadName: string;
  agentId: string;
  agentName: string;
  duration: number;
  notes: string;
  outcome: 'answered' | 'no_answer' | 'busy' | 'wrong_number' | 'voicemail' | 'callback';
  timestamp: string;
}

