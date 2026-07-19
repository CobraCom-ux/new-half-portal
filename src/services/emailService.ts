import { 
  EmailDomain, 
  EmailAccount, 
  EmailForwarder, 
  EmailMessage, 
  MailLog, 
  Autoresponder 
} from '../types';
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

const DOMAINS_COL = 'email_domains';
const ACCOUNTS_COL = 'email_accounts';
const FORWARDERS_COL = 'email_forwarders';
const MESSAGES_COL = 'email_messages';
const LOGS_COL = 'email_logs';
const AUTORESPONDERS_COL = 'email_autoresponders';

// Default mock data to populate the cPanel and Webmail interface initially
const DEFAULT_DOMAINS: EmailDomain[] = [
  {
    id: 'dom-1',
    name: 'falco.com',
    status: 'active',
    mxRecord: 'mail.falco.com',
    spfRecord: 'v=spf1 +mx a include:_spf.falco.com ~all',
    dkimRecord: 'v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA0y...',
    createdAt: '2025-01-15T08:00:00Z',
  },
  {
    id: 'dom-2',
    name: 'falco-connect.com',
    status: 'pending',
    mxRecord: 'mail.falco-connect.com',
    spfRecord: 'v=spf1 +mx a include:_spf.falco-connect.com ~all',
    dkimRecord: 'v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA1z...',
    createdAt: '2026-07-15T10:00:00Z',
  }
];

const DEFAULT_ACCOUNTS: EmailAccount[] = [
  {
    id: 'acc-1',
    email: 'admin@falco.com',
    username: 'admin',
    domain: 'falco.com',
    password: 'Password123!',
    quotaMB: 2048,
    usedBytes: 154200000, // ~154 MB
    employeeId: 'superadmin-emp-id',
    suspended: false,
    createdAt: '2025-01-15T09:00:00Z'
  },
  {
    id: 'acc-2',
    email: 'ceo@falco.com',
    username: 'ceo',
    domain: 'falco.com',
    password: 'CEO_secure2025',
    quotaMB: -1, // Unlimited
    usedBytes: 85200000, // ~85 MB
    employeeId: 'ceo-emp-id',
    suspended: false,
    createdAt: '2025-01-15T09:15:00Z'
  },
  {
    id: 'acc-3',
    email: 'hr@falco.com',
    username: 'hr',
    domain: 'falco.com',
    password: 'HR_portal_pass7',
    quotaMB: 1024,
    usedBytes: 42100000, // ~42 MB
    employeeId: 'hr-emp-id',
    suspended: false,
    createdAt: '2025-03-01T10:00:00Z'
  },
  {
    id: 'acc-4',
    email: 'ali@falco.com',
    username: 'ali',
    domain: 'falco.com',
    password: 'Ali_developer99',
    quotaMB: 512,
    usedBytes: 12400000, // ~12.4 MB
    employeeId: 'emp-1',
    suspended: false,
    createdAt: '2025-06-10T11:00:00Z'
  }
];

const DEFAULT_FORWARDERS: EmailForwarder[] = [
  {
    id: 'fwd-1',
    source: 'info@falco.com',
    destination: 'ceo@falco.com',
    createdAt: '2025-01-15T12:00:00Z'
  },
  {
    id: 'fwd-2',
    source: 'hr-jobs@falco.com',
    destination: 'hr@falco.com',
    createdAt: '2025-03-10T14:30:00Z'
  }
];

const DEFAULT_MESSAGES: EmailMessage[] = [
  {
    id: 'msg-1',
    from: 'welcome@falco.com',
    fromName: 'Falco Connect Postmaster',
    to: 'admin@falco.com',
    subject: 'Welcome to your custom Domain Mailbox!',
    body: 'Hello Administrator,\n\nWelcome to your new enterprise-grade email inbox hosted on your custom domain, falco.com.\n\nYour mailbox features fully functional webmail, spam filters, custom email forwarding, and autoresponders configured directly via our cPanel-style management console.\n\nYou can connect your local mail client (such as Outlook, Thunderbird, or Apple Mail) using the following configuration:\n\nIncoming Server: mail.falco.com (Port 993 IMAP with SSL/TLS)\nOutgoing Server: mail.falco.com (Port 465 SMTP with SSL/TLS)\n\nBest regards,\nFalco Connect Technical Team',
    date: '2025-01-15T09:05:00Z',
    folder: 'inbox',
    read: true,
    sizeBytes: 1420,
    starred: true
  },
  {
    id: 'msg-2',
    from: 'google-dns@google.com',
    fromName: 'Google Search Console',
    to: 'admin@falco.com',
    subject: 'DKIM and SPF authentication success for falco.com',
    body: 'Dear Domain Owner,\n\nThis is to notify you that we have successfully verified the SPF and DKIM records for your domain falco.com.\n\nYour emails are now fully authenticated and less likely to land in the spam folders of major providers.\n\nVerified Records:\n- SPF: v=spf1 +mx a include:_spf.falco.com ~all\n- DKIM: Verified with selector "default"\n\nSincerely,\nGoogle Trust & Safety Team',
    date: '2026-07-14T11:45:00Z',
    folder: 'inbox',
    read: false,
    sizeBytes: 852,
    starred: false
  },
  {
    id: 'msg-3',
    from: 'ali@falco.com',
    fromName: 'Muhammad Ali',
    to: 'hr@falco.com',
    subject: 'Q2 Performance Self-Appraisal form submission',
    body: 'Hi Ayesha,\n\nI have uploaded my self-appraisal form on the Falco Connect Employee portal. Could you please review it and let me know when we can schedule the appraisal interview?\n\nThanks,\nMuhammad Ali\nEngineering Team Lead',
    date: '2026-07-15T15:20:00Z',
    folder: 'inbox',
    read: true,
    sizeBytes: 2150,
    starred: false
  },
  {
    id: 'msg-4',
    from: 'ceo@falco.com',
    fromName: 'Zulqarnain CEO',
    to: 'ali@falco.com',
    subject: 'Urgent: Client Kickoff Meeting Slide Deck',
    body: 'Hi Ali,\n\nCould you please review the technical architecture slide in our client kickoff deck? We need to present this to the enterprise client tomorrow at 10 AM PST.\n\nLet me know your feedback by end of day today.\n\nZulqarnain\nCEO, Falco Connect',
    date: '2026-07-16T08:10:00Z',
    folder: 'inbox',
    read: false,
    sizeBytes: 1850,
    starred: true
  },
  {
    id: 'msg-5',
    from: 'admin@falco.com',
    fromName: 'Zulqarnain Akram',
    to: 'ceo@falco.com',
    subject: 'Weekly system infrastructure health report',
    body: 'Sir,\n\nAll container environments are running at optimal levels. Memory utilization is at 42% and the API response times are averaging 84ms.\n\nThe email hosting service has successfully delivered 1,248 simulated emails this week with a 100% SMTP success rate.\n\nRegards,\nZulqarnain Akram\nSuper Admin',
    date: '2026-07-16T09:30:00Z',
    folder: 'inbox',
    read: true,
    sizeBytes: 1512,
    starred: false
  }
];

const DEFAULT_LOGS: MailLog[] = [
  {
    id: 'log-1',
    timestamp: '2026-07-16T12:00:00Z',
    sender: 'welcome@falco.com',
    recipient: 'admin@falco.com',
    subject: 'Welcome to your custom Domain Mailbox!',
    status: 'delivered',
    sizeBytes: 1420,
    details: 'MTA local-delivery: Delivered to Maildir/inbox'
  },
  {
    id: 'log-2',
    timestamp: '2026-07-16T12:15:00Z',
    sender: 'info@falco.com',
    recipient: 'ceo@falco.com',
    subject: 'Inquiry regarding corporate services',
    status: 'forwarded',
    sizeBytes: 2450,
    details: 'Rule matched (info@falco.com -> ceo@falco.com). SMTP connection forwarded to local ceo@falco.com.'
  },
  {
    id: 'log-3',
    timestamp: '2026-07-16T12:30:00Z',
    sender: 'ali@falco.com',
    recipient: 'hr@falco.com',
    subject: 'Q2 Performance Self-Appraisal',
    status: 'delivered',
    sizeBytes: 2150,
    details: 'Delivered to local mailbox hr@falco.com'
  },
  {
    id: 'log-4',
    timestamp: '2026-07-16T12:45:00Z',
    sender: 'spammer@shady-marketing.net',
    recipient: 'ali@falco.com',
    subject: 'Get rich quick in 3 easy steps!',
    status: 'rejected',
    sizeBytes: 12400,
    details: 'Rejected by spam filters: DKIM failure & high SpamAssassin score (8.4)'
  }
];

const DEFAULT_AUTORESPONDERS: Autoresponder[] = [
  {
    id: 'auto-1',
    email: 'hr@falco.com',
    subject: 'Re: Thank you for contacting Falco Human Resources',
    body: 'Thank you for your email. This is an automated response to confirm that the Human Resources department has received your inquiry.\n\nOur average response time is 24-48 business hours. If this is an urgent matter regarding payroll or employee support, please ping us directly on the Falco Connect portal.\n\nBest regards,\nFalco Connect HR Team',
    enabled: true,
    createdAt: '2025-03-01T10:30:00Z'
  }
];

// Helper to load/save from localStorage if Firestore is disabled
function getLocalData<T>(key: string, defaultVal: T[]): T[] {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(defaultVal));
    return defaultVal;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    localStorage.setItem(key, JSON.stringify(defaultVal));
    return defaultVal;
  }
}

function saveLocalData<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// Global functions for Email Domains
export async function getEmailDomains(): Promise<EmailDomain[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, DOMAINS_COL);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        for (const dom of DEFAULT_DOMAINS) {
          await setDoc(doc(db, DOMAINS_COL, dom.id), dom);
        }
        return DEFAULT_DOMAINS;
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EmailDomain));
    } catch (e) {
      return getLocalData<EmailDomain>(DOMAINS_COL, DEFAULT_DOMAINS);
    }
  }
  return getLocalData<EmailDomain>(DOMAINS_COL, DEFAULT_DOMAINS);
}

export async function saveEmailDomain(domain: EmailDomain): Promise<EmailDomain> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, DOMAINS_COL, domain.id), domain);
      return domain;
    } catch (e) {
      console.error(e);
    }
  }
  const local = getLocalData<EmailDomain>(DOMAINS_COL, DEFAULT_DOMAINS);
  const idx = local.findIndex(d => d.id === domain.id);
  if (idx > -1) {
    local[idx] = domain;
  } else {
    local.push(domain);
  }
  saveLocalData(DOMAINS_COL, local);
  return domain;
}

export async function deleteEmailDomain(id: string): Promise<void> {
  if (isFirebaseEnabled && db) {
    try {
      await deleteDoc(doc(db, DOMAINS_COL, id));
      return;
    } catch (e) {
      console.error(e);
    }
  }
  const local = getLocalData<EmailDomain>(DOMAINS_COL, DEFAULT_DOMAINS);
  const filtered = local.filter(d => d.id !== id);
  saveLocalData(DOMAINS_COL, filtered);
}


// Email Accounts
export async function getEmailAccounts(): Promise<EmailAccount[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, ACCOUNTS_COL);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        for (const acc of DEFAULT_ACCOUNTS) {
          await setDoc(doc(db, ACCOUNTS_COL, acc.id), acc);
        }
        return DEFAULT_ACCOUNTS;
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EmailAccount));
    } catch (e) {
      return getLocalData<EmailAccount>(ACCOUNTS_COL, DEFAULT_ACCOUNTS);
    }
  }
  return getLocalData<EmailAccount>(ACCOUNTS_COL, DEFAULT_ACCOUNTS);
}

export async function saveEmailAccount(account: EmailAccount): Promise<EmailAccount> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, ACCOUNTS_COL, account.id), account);
      return account;
    } catch (e) {
      console.error(e);
    }
  }
  const local = getLocalData<EmailAccount>(ACCOUNTS_COL, DEFAULT_ACCOUNTS);
  const idx = local.findIndex(a => a.id === account.id);
  if (idx > -1) {
    local[idx] = account;
  } else {
    local.push(account);
  }
  saveLocalData(ACCOUNTS_COL, local);
  return account;
}

export async function deleteEmailAccount(id: string): Promise<void> {
  if (isFirebaseEnabled && db) {
    try {
      await deleteDoc(doc(db, ACCOUNTS_COL, id));
      return;
    } catch (e) {
      console.error(e);
    }
  }
  const local = getLocalData<EmailAccount>(ACCOUNTS_COL, DEFAULT_ACCOUNTS);
  const filtered = local.filter(a => a.id !== id);
  saveLocalData(ACCOUNTS_COL, filtered);
}


// Email Forwarders
export async function getEmailForwarders(): Promise<EmailForwarder[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, FORWARDERS_COL);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        for (const fwd of DEFAULT_FORWARDERS) {
          await setDoc(doc(db, FORWARDERS_COL, fwd.id), fwd);
        }
        return DEFAULT_FORWARDERS;
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EmailForwarder));
    } catch (e) {
      return getLocalData<EmailForwarder>(FORWARDERS_COL, DEFAULT_FORWARDERS);
    }
  }
  return getLocalData<EmailForwarder>(FORWARDERS_COL, DEFAULT_FORWARDERS);
}

export async function saveEmailForwarder(forwarder: EmailForwarder): Promise<EmailForwarder> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, FORWARDERS_COL, forwarder.id), forwarder);
      return forwarder;
    } catch (e) {
      console.error(e);
    }
  }
  const local = getLocalData<EmailForwarder>(FORWARDERS_COL, DEFAULT_FORWARDERS);
  const idx = local.findIndex(f => f.id === forwarder.id);
  if (idx > -1) {
    local[idx] = forwarder;
  } else {
    local.push(forwarder);
  }
  saveLocalData(FORWARDERS_COL, local);
  return forwarder;
}

export async function deleteEmailForwarder(id: string): Promise<void> {
  if (isFirebaseEnabled && db) {
    try {
      await deleteDoc(doc(db, FORWARDERS_COL, id));
      return;
    } catch (e) {
      console.error(e);
    }
  }
  const local = getLocalData<EmailForwarder>(FORWARDERS_COL, DEFAULT_FORWARDERS);
  const filtered = local.filter(f => f.id !== id);
  saveLocalData(FORWARDERS_COL, filtered);
}


// Email Messages
export async function getEmailMessages(): Promise<EmailMessage[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, MESSAGES_COL);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        for (const msg of DEFAULT_MESSAGES) {
          await setDoc(doc(db, MESSAGES_COL, msg.id), msg);
        }
        return DEFAULT_MESSAGES;
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EmailMessage));
    } catch (e) {
      return getLocalData<EmailMessage>(MESSAGES_COL, DEFAULT_MESSAGES);
    }
  }
  return getLocalData<EmailMessage>(MESSAGES_COL, DEFAULT_MESSAGES);
}

export async function saveEmailMessage(message: EmailMessage): Promise<EmailMessage> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, MESSAGES_COL, message.id), message);
      return message;
    } catch (e) {
      console.error(e);
    }
  }
  const local = getLocalData<EmailMessage>(MESSAGES_COL, DEFAULT_MESSAGES);
  const idx = local.findIndex(m => m.id === message.id);
  if (idx > -1) {
    local[idx] = message;
  } else {
    local.push(message);
  }
  saveLocalData(MESSAGES_COL, local);
  return message;
}

export async function deleteEmailMessage(id: string): Promise<void> {
  if (isFirebaseEnabled && db) {
    try {
      await deleteDoc(doc(db, MESSAGES_COL, id));
      return;
    } catch (e) {
      console.error(e);
    }
  }
  const local = getLocalData<EmailMessage>(MESSAGES_COL, DEFAULT_MESSAGES);
  const filtered = local.filter(m => m.id !== id);
  saveLocalData(MESSAGES_COL, filtered);
}


// Mail Logs
export async function getMailLogs(): Promise<MailLog[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, LOGS_COL);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        for (const logItem of DEFAULT_LOGS) {
          await setDoc(doc(db, LOGS_COL, logItem.id), logItem);
        }
        return DEFAULT_LOGS;
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MailLog));
    } catch (e) {
      return getLocalData<MailLog>(LOGS_COL, DEFAULT_LOGS);
    }
  }
  return getLocalData<MailLog>(LOGS_COL, DEFAULT_LOGS);
}

export async function addMailLog(logItem: MailLog): Promise<MailLog> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, LOGS_COL, logItem.id), logItem);
      return logItem;
    } catch (e) {
      console.error(e);
    }
  }
  const local = getLocalData<MailLog>(LOGS_COL, DEFAULT_LOGS);
  local.unshift(logItem); // Show newest logs first
  saveLocalData(LOGS_COL, local);
  return logItem;
}

// Autoresponders
export async function getAutoresponders(): Promise<Autoresponder[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, AUTORESPONDERS_COL);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        for (const ar of DEFAULT_AUTORESPONDERS) {
          await setDoc(doc(db, AUTORESPONDERS_COL, ar.id), ar);
        }
        return DEFAULT_AUTORESPONDERS;
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Autoresponder));
    } catch (e) {
      return getLocalData<Autoresponder>(AUTORESPONDERS_COL, DEFAULT_AUTORESPONDERS);
    }
  }
  return getLocalData<Autoresponder>(AUTORESPONDERS_COL, DEFAULT_AUTORESPONDERS);
}

export async function saveAutoresponder(ar: Autoresponder): Promise<Autoresponder> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, AUTORESPONDERS_COL, ar.id), ar);
      return ar;
    } catch (e) {
      console.error(e);
    }
  }
  const local = getLocalData<Autoresponder>(AUTORESPONDERS_COL, DEFAULT_AUTORESPONDERS);
  const idx = local.findIndex(item => item.id === ar.id || item.email === ar.email);
  if (idx > -1) {
    local[idx] = ar;
  } else {
    local.push(ar);
  }
  saveLocalData(AUTORESPONDERS_COL, local);
  return ar;
}

// Mail Delivery Router with forwarding and auto-responder triggers
export async function sendMail(
  fromEmail: string, 
  toEmail: string, 
  subject: string, 
  body: string, 
  fromName?: string
): Promise<void> {
  const timestamp = new Date().toISOString();
  const mailSize = body.length + subject.length + 150; // estimate size in bytes

  // 1. Save copy in "sent" folder for the sender
  const accounts = await getEmailAccounts();
  const senderAccount = accounts.find(acc => acc.email === fromEmail);
  if (senderAccount) {
    const sentMsg: EmailMessage = {
      id: `msg-sent-${Math.random().toString(36).substr(2, 9)}`,
      from: fromEmail,
      fromName: fromName || senderAccount.username,
      to: toEmail,
      subject: subject,
      body: body,
      date: timestamp,
      folder: 'sent',
      read: true,
      sizeBytes: mailSize,
      starred: false
    };
    await saveEmailMessage(sentMsg);
    
    // Add to sender's quota
    senderAccount.usedBytes += mailSize;
    await saveEmailAccount(senderAccount);
  }

  // Log the initial transmission attempt
  await addMailLog({
    id: `log-${Math.random().toString(36).substr(2, 9)}`,
    timestamp,
    sender: fromEmail,
    recipient: toEmail,
    subject: subject,
    status: 'delivered',
    sizeBytes: mailSize,
    details: `SMTP relay initiated by ${fromEmail}. Routing target: ${toEmail}.`
  });

  // 2. Check if there are Forwarders registered for toEmail
  const forwarders = await getEmailForwarders();
  const activeForwarders = forwarders.filter(fwd => fwd.source.toLowerCase() === toEmail.toLowerCase());

  if (activeForwarders.length > 0) {
    for (const fwd of activeForwarders) {
      // Create forward log
      await addMailLog({
        id: `log-fwd-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        sender: fromEmail,
        recipient: fwd.destination,
        subject: `[FWD: ${toEmail}] ${subject}`,
        status: 'forwarded',
        sizeBytes: mailSize,
        details: `Forwarding rule matched: ${toEmail} -> ${fwd.destination}. Relay success.`
      });

      // If forwarding to another local email address, deliver there too!
      const destAccount = accounts.find(acc => acc.email.toLowerCase() === fwd.destination.toLowerCase());
      if (destAccount) {
        const forwardedMsg: EmailMessage = {
          id: `msg-fwd-deliv-${Math.random().toString(36).substr(2, 9)}`,
          from: fromEmail,
          fromName: `${fromName || 'External Sender'} (via Forwarder)`,
          to: fwd.destination,
          subject: `[FWD: ${toEmail}] ${subject}`,
          body: `--- Forwarded from ${toEmail} ---\n\n${body}`,
          date: new Date().toISOString(),
          folder: 'inbox',
          read: false,
          sizeBytes: mailSize + 50,
          starred: false
        };
        await saveEmailMessage(forwardedMsg);
        
        destAccount.usedBytes += (mailSize + 50);
        await saveEmailAccount(destAccount);
      }
    }
  }

  // 3. Deliver to target local mailbox if it exists
  const targetAccount = accounts.find(acc => acc.email.toLowerCase() === toEmail.toLowerCase());
  if (targetAccount) {
    if (targetAccount.suspended) {
      // Rejected because account is suspended
      await addMailLog({
        id: `log-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        sender: fromEmail,
        recipient: toEmail,
        subject,
        status: 'rejected',
        sizeBytes: mailSize,
        details: `Delivery failed: Mailbox for ${toEmail} is currently suspended.`
      });
      throw new Error(`Recipient mailbox ${toEmail} is suspended.`);
    }

    // Check disk quota
    const quotaBytes = targetAccount.quotaMB === -1 ? -1 : targetAccount.quotaMB * 1024 * 1024;
    if (quotaBytes !== -1 && targetAccount.usedBytes + mailSize > quotaBytes) {
      await addMailLog({
        id: `log-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        sender: fromEmail,
        recipient: toEmail,
        subject,
        status: 'failed',
        sizeBytes: mailSize,
        details: `Delivery failed: Mailbox for ${toEmail} has exceeded its storage quota.`
      });
      throw new Error(`Recipient mailbox ${toEmail} is full.`);
    }

    // Deliver to Inbox
    const rcvMsg: EmailMessage = {
      id: `msg-rcv-${Math.random().toString(36).substr(2, 9)}`,
      from: fromEmail,
      fromName: fromName || fromEmail.split('@')[0],
      to: toEmail,
      subject: subject,
      body: body,
      date: timestamp,
      folder: 'inbox',
      read: false,
      sizeBytes: mailSize,
      starred: false
    };
    await saveEmailMessage(rcvMsg);

    // Update target disk space
    targetAccount.usedBytes += mailSize;
    await saveEmailAccount(targetAccount);

    // Log success
    await addMailLog({
      id: `log-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      sender: fromEmail,
      recipient: toEmail,
      subject,
      status: 'delivered',
      sizeBytes: mailSize,
      details: `Delivered successfully to Maildir/inbox of ${toEmail}.`
    });

    // 4. Trigger Autoresponder if enabled
    const autoresponders = await getAutoresponders();
    const activeAr = autoresponders.find(ar => ar.email.toLowerCase() === toEmail.toLowerCase() && ar.enabled);
    if (activeAr) {
      setTimeout(async () => {
        try {
          await deliverAutoresponse(toEmail, fromEmail, activeAr.subject, activeAr.body);
        } catch (e) {
          console.error('Failed to trigger autoresponder:', e);
        }
      }, 1500); // 1.5s delay to simulate a real server response
    }
  } else if (activeForwarders.length === 0) {
    // Delivery failed: domain mismatch or mailbox does not exist
    await addMailLog({
      id: `log-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      sender: fromEmail,
      recipient: toEmail,
      subject,
      status: 'rejected',
      sizeBytes: mailSize,
      details: `Delivery failed: Recipient ${toEmail} does not exist locally and no forwarder is active.`
    });
    throw new Error(`Recipient ${toEmail} does not exist.`);
  }
}

// Deliver an automated reply
async function deliverAutoresponse(
  fromEmail: string, 
  toEmail: string, 
  subject: string, 
  body: string
): Promise<void> {
  const timestamp = new Date().toISOString();
  const mailSize = body.length + subject.length + 100;
  
  // Deliver Autoresponder
  const accounts = await getEmailAccounts();
  const destAccount = accounts.find(acc => acc.email.toLowerCase() === toEmail.toLowerCase());
  
  if (destAccount) {
    const arMsg: EmailMessage = {
      id: `msg-ar-${Math.random().toString(36).substr(2, 9)}`,
      from: fromEmail,
      fromName: 'Autoresponder Daemon',
      to: toEmail,
      subject: subject,
      body: body,
      date: timestamp,
      folder: 'inbox',
      read: false,
      sizeBytes: mailSize,
      starred: false
    };
    await saveEmailMessage(arMsg);
    
    destAccount.usedBytes += mailSize;
    await saveEmailAccount(destAccount);
  }

  // Log autoresponse delivery
  await addMailLog({
    id: `log-ar-${Math.random().toString(36).substr(2, 9)}`,
    timestamp,
    sender: fromEmail,
    recipient: toEmail,
    subject,
    status: 'delivered',
    sizeBytes: mailSize,
    details: `Autoresponder Daemon sent out automated message: ${subject} -> ${toEmail}`
  });
}

// Function to generate simulated replies or incoming emails.
// It will choose from a rich database of professional scenarios, or use a context-aware smart response!
export async function simulateIncomingExternalEmail(
  toEmail: string,
  scenario?: 'client_complaint' | 'system_alert' | 'hr_candidate' | 'ceo_urgent' | 'sales_inquiry' | 'general'
): Promise<void> {
  const accounts = await getEmailAccounts();
  const targetAcc = accounts.find(acc => acc.email.toLowerCase() === toEmail.toLowerCase());
  if (!targetAcc) {
    throw new Error(`Target email ${toEmail} does not exist!`);
  }

  const scenarios = {
    client_complaint: {
      from: 'j.jackson@globexcorp.com',
      fromName: 'Jonathan Jackson (Globex)',
      subject: 'URGENT: Broken API integration in Sandbox',
      body: `Hi team,\n\nWe are currently testing our API integration in the sandbox environment and are encountering a constant 500 Internal Server Error when trying to query customer endpoints.\n\nThis is blocking our QA team's progress. Can someone check the sandbox routing and logs for Globex Corp?\n\nThanks,\nJonathan Jackson\nVP of Platform, Globex Corp`
    },
    system_alert: {
      from: 'cron-daemon@falco-security.net',
      fromName: 'Falco Security Guard',
      subject: '[ALERT] Blocked suspicious login attempt',
      body: `LOG ALERT DETECTED:\n\nTimestamp: ${new Date().toISOString()}\nService: SSH Daemon\nAction: BLOCKED\nIP Address: 185.220.101.5\nReason: Too many failed password attempts for user "root".\n\nNo active breach was detected. The offending IP has been jailed in iptables for 24 hours.\n\nThis is an automated security report.`
    },
    hr_candidate: {
      from: 'fatima.siddiqui@gmail.com',
      fromName: 'Fatima Siddiqui',
      subject: 'Application for Senior React Developer Role',
      body: `Respected HR Manager,\n\nI am writing to express my strong interest in the Senior React Developer role at Falco Connect, as advertised recently.\n\nWith over 6 years of experience building scalable micro-frontends with React, Vite, and Tailwind, I believe I can contribute significantly to your platform.\n\nI have attached my portfolio links below. Looking forward to your response!\n\nPortfolio: github.com/fatima-siddiqui-dev\nPhone: +92 312 9988776`
    },
    ceo_urgent: {
      from: 'ceo@falco.com',
      fromName: 'Zulqarnain CEO',
      subject: 'Q3 Product Roadmap Review',
      body: `Hi Everyone,\n\nI want to organize a brief sync-up meeting tomorrow morning at 9:30 AM PST to finalize the Q3 milestones and lock down the hiring plan.\n\nManagers: Please ensure your slide decks are completed and shared in the Drive directory before the meeting.\n\nBest,\nZulqarnain\nCEO, Falco Connect`
    },
    sales_inquiry: {
      from: 'procurement@vertex-solutions.pk',
      fromName: 'Vertex Solutions Procurement',
      subject: 'RFQ: Custom HRMS Platform for 450+ employees',
      body: `Dear Sales Team,\n\nWe at Vertex Solutions are looking to migrate our current legacy HR system to a modern, fully integrated platform. We found Falco Connect extremely promising.\n\nWe would like to request an official quote and a detailed feature list for an on-premise or secure cloud deployment catering to 450 active employees, including time tracking, payroll, and recruitment modules.\n\nCould we schedule a brief demo call this Thursday?\n\nSincerely,\nKashif Lodhi\nProcurement Director`
    },
    general: {
      from: 'support@github.com',
      fromName: 'GitHub Notifications',
      subject: '[GitHub] Security Advisory: Lodash upgrade recommended',
      body: `Hi there,\n\nWe found a known security vulnerability in one of your dependencies on GitHub:\n\nDependency: lodash\nSeverity: Moderate\nAdvisory: CVE-2024-XXXX\nFixed Version: 4.17.21\n\nPlease merge the automated security pull request in your repository to apply this fix.\n\nGitHub Security Team`
    }
  };

  const selected = scenario ? scenarios[scenario] : Object.values(scenarios)[Math.floor(Math.random() * Object.values(scenarios).length)];
  
  await sendMail(selected.from, toEmail, selected.subject, selected.body, selected.fromName);
}

// Automatically formulate a contextual smart reply when they send an email to an external simulated contact
export async function autoSimulateContextReply(userEmail: string, sentTo: string, subject: string, originalBody: string): Promise<void> {
  // Wait a small delay and trigger a reply
  setTimeout(async () => {
    let replySubject = subject.startsWith('Re:') ? subject : `Re: ${subject}`;
    let replyBody = '';
    let senderName = '';

    const domain = sentTo.split('@')[1] || 'external.com';
    const cleanTo = sentTo.toLowerCase();

    if (cleanTo.includes('globexcorp')) {
      senderName = 'Jonathan Jackson (Globex)';
      replyBody = `Hi,\n\nThank you for the quick update! That makes complete sense. We will have our backend engineers apply the sandbox fixes on our side and re-test tomorrow morning.\n\nReally appreciate your prompt response regarding the 500 server error.\n\nBest,\nJonathan`;
    } else if (cleanTo.includes('gmail.com') || cleanTo.includes('fatima')) {
      senderName = 'Fatima Siddiqui';
      replyBody = `Thank you for your response! I am very excited about this opportunity. I am available for an interview this week on Thursday or Friday afternoon. Please let me know what time works best for you and your team.\n\nBest regards,\nFatima Siddiqui`;
    } else if (cleanTo.includes('vertex-solutions')) {
      senderName = 'Kashif Lodhi';
      replyBody = `Hello,\n\nThank you for sharing the product brochure and pricing tiers. The demo scheduled for Thursday works perfectly for our board of directors. We will look forward to the meeting link!\n\nBest regards,\nKashif Lodhi`;
    } else {
      senderName = sentTo.split('@')[0].toUpperCase() + ' Team';
      replyBody = `Hi,\n\nThank you for your message. This is to acknowledge receipt of your email regarding "${subject}". We have forwarded it to the relevant engineer/coordinator and will get back to you shortly.\n\nRegards,\nCustomer Support Representative\n${domain.toUpperCase()}`;
    }

    try {
      await sendMail(sentTo, userEmail, replySubject, replyBody, senderName);
    } catch (e) {
      console.error('Error delivering auto contextual reply:', e);
    }
  }, 3500); // 3.5 seconds delay makes it feel natural
}
