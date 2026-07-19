import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { hasPermission } from '../../utils/permissions';
import { 
  getAllEmployees, 
} from '../../services/employeeService';
import {
  getEmailDomains,
  saveEmailDomain,
  deleteEmailDomain,
  getEmailAccounts,
  saveEmailAccount,
  deleteEmailAccount,
  getEmailForwarders,
  saveEmailForwarder,
  deleteEmailForwarder,
  getEmailMessages,
  saveEmailMessage,
  deleteEmailMessage,
  getMailLogs,
  addMailLog,
  getAutoresponders,
  saveAutoresponder,
  sendMail,
  simulateIncomingExternalEmail,
  autoSimulateContextReply
} from '../../services/emailService';
import { 
  EmailDomain, 
  EmailAccount, 
  EmailForwarder, 
  EmailMessage, 
  MailLog, 
  Autoresponder,
  Employee
} from '../../types';
import { 
  Mail, 
  Inbox, 
  Send, 
  Settings, 
  CheckCircle2, 
  AlertTriangle, 
  Trash2, 
  Plus, 
  Search, 
  RefreshCw, 
  Key, 
  HardDrive, 
  ExternalLink, 
  Sparkles, 
  FileText, 
  CornerUpLeft, 
  Star, 
  User, 
  Info, 
  Lock, 
  Terminal, 
  ArrowRight,
  BadgeAlert,
  Sliders,
  CheckCircle,
  Eye,
  Activity
} from 'lucide-react';

export const EmailHosting: React.FC = () => {
  const { user, logout } = useAuth();
  const isAdmin = user ? hasPermission(user.role, 'MANAGE_SETTINGS') : false;

  // Tabs: 'dashboard', 'accounts', 'forwarders', 'autoresponders', 'domains', 'logs', 'webmail'
  const [activeTab, setActiveTab] = useState<string>('accounts');

  // Service State
  const [domains, setDomains] = useState<EmailDomain[]>([]);
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [forwarders, setForwarders] = useState<EmailForwarder[]>([]);
  const [messages, setMessages] = useState<EmailMessage[]>([]);
  const [logs, setLogs] = useState<MailLog[]>([]);
  const [autoresponders, setAutoresponders] = useState<Autoresponder[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  // Loading States
  const [loading, setLoading] = useState<boolean>(true);
  const [dnsVerifying, setDnsVerifying] = useState<string | null>(null);

  // Search & Filter state
  const [accountSearch, setAccountSearch] = useState<string>('');
  const [logSearch, setLogSearch] = useState<string>('');

  // Webmail Active State
  const [webmailAccount, setWebmailAccount] = useState<string>('');
  const [webmailFolder, setWebmailFolder] = useState<'inbox' | 'sent' | 'drafts' | 'trash'>('inbox');
  const [selectedMessage, setSelectedMessage] = useState<EmailMessage | null>(null);
  const [composeOpen, setComposeOpen] = useState<boolean>(false);
  const [webmailSearch, setWebmailSearch] = useState<string>('');

  // Compose Message State
  const [composeTo, setComposeTo] = useState<string>('');
  const [composeSubject, setComposeSubject] = useState<string>('');
  const [composeBody, setComposeBody] = useState<string>('');
  const [sendingEmail, setSendingEmail] = useState<boolean>(false);

  // Modal forms states
  const [accountModalOpen, setAccountModalOpen] = useState<boolean>(false);
  const [forwarderModalOpen, setForwarderModalOpen] = useState<boolean>(false);
  const [domainModalOpen, setDomainModalOpen] = useState<boolean>(false);
  const [quotaModalOpen, setQuotaModalOpen] = useState<boolean>(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState<boolean>(false);
  const [arModalOpen, setArModalOpen] = useState<boolean>(false);

  // Selected for modals
  const [selectedAccount, setSelectedAccount] = useState<EmailAccount | null>(null);

  // Form Fields State
  const [newAccUsername, setNewAccUsername] = useState<string>('');
  const [newAccDomain, setNewAccDomain] = useState<string>('falco.com');
  const [newAccPassword, setNewAccPassword] = useState<string>('');
  const [newAccQuota, setNewAccQuota] = useState<number>(1024);
  const [newAccEmployeeId, setNewAccEmployeeId] = useState<string>('');

  const [newFwdSource, setNewFwdSource] = useState<string>('');
  const [newFwdSourceDomain, setNewFwdSourceDomain] = useState<string>('falco.com');
  const [newFwdDest, setNewFwdDest] = useState<string>('');

  const [newDomName, setNewDomName] = useState<string>('');

  const [editQuotaVal, setEditQuotaVal] = useState<number>(1024);
  const [editPasswordVal, setEditPasswordVal] = useState<string>('');

  const [arEmail, setArEmail] = useState<string>('');
  const [arSubject, setArSubject] = useState<string>('');
  const [arBody, setArBody] = useState<string>('');
  const [arEnabled, setArEnabled] = useState<boolean>(true);

  // Status Message banner state
  const [statusMessage, setStatusMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  // Simulate Email tool state
  const [simTo, setSimTo] = useState<string>('');
  const [simScenario, setSimScenario] = useState<string>('sales_inquiry');
  const [simulating, setSimulating] = useState<boolean>(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [doms, accs, fwds, msgs, lgs, ars, emps] = await Promise.all([
        getEmailDomains(),
        getEmailAccounts(),
        getEmailForwarders(),
        getEmailMessages(),
        getMailLogs(),
        getAutoresponders(),
        getAllEmployees()
      ]);

      setDomains(doms);
      setAccounts(accs);
      setForwarders(fwds);
      setMessages(msgs);
      setLogs(lgs);
      setAutoresponders(ars);
      setEmployees(emps);

      // Pre-select first email account for webmail if none selected
      if (accs.length > 0 && !webmailAccount) {
        // If current user has a linked account, select that
        const matched = accs.find(a => a.employeeId === user?.employeeId || a.email.startsWith(user?.email.split('@')[0] || ''));
        setWebmailAccount(matched ? matched.email : accs[0].email);
      }
    } catch (e) {
      console.error(e);
      showBanner('error', 'Failed to retrieve email hosting parameters.');
    } finally {
      setLoading(false);
    }
  };

  const showBanner = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => {
      setStatusMessage(null);
    }, 5000);
  };

  // Create Email Account
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccUsername) return;
    const fullEmail = `${newAccUsername.trim().toLowerCase()}@${newAccDomain}`;
    
    // Check if duplicate
    if (accounts.some(acc => acc.email === fullEmail)) {
      showBanner('error', `Email account ${fullEmail} already exists.`);
      return;
    }

    try {
      const newAcc: EmailAccount = {
        id: `acc-${Math.random().toString(36).substr(2, 9)}`,
        email: fullEmail,
        username: newAccUsername.trim().toLowerCase(),
        domain: newAccDomain,
        password: newAccPassword || 'TemporaryPass99!',
        quotaMB: Number(newAccQuota),
        usedBytes: 0,
        employeeId: newAccEmployeeId || undefined,
        suspended: false,
        createdAt: new Date().toISOString()
      };

      await saveEmailAccount(newAcc);
      
      // Log cPanel action
      const timestamp = new Date().toISOString();
      await addMailLog({
        id: `log-cp-${Math.random().toString(36).substr(2, 9)}`,
        timestamp,
        sender: 'cPanel System',
        recipient: fullEmail,
        subject: 'Mailbox Created',
        status: 'delivered',
        sizeBytes: 0,
        details: `Created mailbox ${fullEmail} with quota ${newAccQuota === -1 ? 'Unlimited' : newAccQuota + 'MB'}`
      });

      // Send welcome message to the new account
      const welcomeMsg: EmailMessage = {
        id: `msg-welcome-${Math.random().toString(36).substr(2, 9)}`,
        from: 'postmaster@' + newAccDomain,
        fromName: 'cPanel Mail Server',
        to: fullEmail,
        subject: `Welcome to your new email account ${fullEmail}!`,
        body: `Dear ${newAccUsername},\n\nYour mailbox is successfully configured on the mail server. You can now use the Webmail client tab to read, write, and manage messages.\n\nSettings Info:\n- Login User: ${fullEmail}\n- IMAP Host: mail.${newAccDomain} (Port 993, SSL/TLS)\n- SMTP Host: mail.${newAccDomain} (Port 465, SSL/TLS)\n\nWelcome on board!\n\nRegards,\ncPanel Postmaster`,
        date: timestamp,
        folder: 'inbox',
        read: false,
        sizeBytes: 850,
        starred: true
      };
      await saveEmailMessage(welcomeMsg);

      showBanner('success', `Created mailbox ${fullEmail} successfully.`);
      setAccountModalOpen(false);
      
      // Reset fields
      setNewAccUsername('');
      setNewAccPassword('');
      setNewAccEmployeeId('');

      fetchData();
    } catch (err) {
      showBanner('error', 'Failed to create email account.');
    }
  };

  // Toggle Account Suspended
  const handleToggleSuspend = async (acc: EmailAccount) => {
    try {
      const updated = { ...acc, suspended: !acc.suspended };
      await saveEmailAccount(updated);
      await addMailLog({
        id: `log-cp-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        sender: 'cPanel Admin',
        recipient: acc.email,
        subject: acc.suspended ? 'Mailbox Activated' : 'Mailbox Suspended',
        status: 'delivered',
        sizeBytes: 0,
        details: `Mailbox ${acc.email} status changed to ${updated.suspended ? 'Suspended' : 'Active'}`
      });
      showBanner('success', `Mailbox ${acc.email} is now ${updated.suspended ? 'suspended' : 'active'}.`);
      fetchData();
    } catch (e) {
      showBanner('error', 'Action failed.');
    }
  };

  // Delete Account
  const handleDeleteAccount = async (id: string, email: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete mailbox ${email}? All emails and settings will be purged!`)) {
      return;
    }
    try {
      await deleteEmailAccount(id);
      // Delete associated messages
      const associatedMsgs = messages.filter(m => m.to === email || m.from === email);
      for (const m of associatedMsgs) {
        await deleteEmailMessage(m.id);
      }
      showBanner('success', `Permanently deleted mailbox ${email}.`);
      fetchData();
    } catch (e) {
      showBanner('error', 'Deletion failed.');
    }
  };

  // Save Quota Change
  const handleSaveQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    try {
      const updated = { ...selectedAccount, quotaMB: Number(editQuotaVal) };
      await saveEmailAccount(updated);
      showBanner('success', `Updated storage quota for ${selectedAccount.email}.`);
      setQuotaModalOpen(false);
      fetchData();
    } catch (e) {
      showBanner('error', 'Quota update failed.');
    }
  };

  // Save Password Change
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount || !editPasswordVal) return;
    try {
      const updated = { ...selectedAccount, password: editPasswordVal };
      await saveEmailAccount(updated);
      showBanner('success', `Password changed successfully for ${selectedAccount.email}.`);
      setPasswordModalOpen(false);
      setEditPasswordVal('');
      fetchData();
    } catch (e) {
      showBanner('error', 'Password update failed.');
    }
  };

  // Add Forwarder
  const handleCreateForwarder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFwdSource || !newFwdDest) return;
    const sourceEmail = `${newFwdSource.trim().toLowerCase()}@${newFwdSourceDomain}`;

    try {
      const newFwd: EmailForwarder = {
        id: `fwd-${Math.random().toString(36).substr(2, 9)}`,
        source: sourceEmail,
        destination: newFwdDest.trim().toLowerCase(),
        createdAt: new Date().toISOString()
      };
      await saveEmailForwarder(newFwd);
      showBanner('success', `Forwarder rule added: ${sourceEmail} -> ${newFwdDest}`);
      setForwarderModalOpen(false);
      setNewFwdSource('');
      setNewFwdDest('');
      fetchData();
    } catch (e) {
      showBanner('error', 'Failed to create forwarding rule.');
    }
  };

  // Delete Forwarder
  const handleDeleteForwarder = async (id: string, source: string, dest: string) => {
    if (!window.confirm(`Delete forwarding rule: ${source} -> ${dest}?`)) return;
    try {
      await deleteEmailForwarder(id);
      showBanner('success', 'Forwarding rule removed.');
      fetchData();
    } catch (e) {
      showBanner('error', 'Action failed.');
    }
  };

  // Add Domain
  const handleCreateDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomName) return;
    const cleanDom = newDomName.trim().toLowerCase();

    // Check duplicate
    if (domains.some(d => d.name === cleanDom)) {
      showBanner('error', 'Domain is already registered.');
      return;
    }

    try {
      const newDom: EmailDomain = {
        id: `dom-${Math.random().toString(36).substr(2, 9)}`,
        name: cleanDom,
        status: 'pending',
        mxRecord: `mail.${cleanDom}`,
        spfRecord: `v=spf1 +mx a include:_spf.${cleanDom} ~all`,
        dkimRecord: `v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA${Math.random().toString(36).substring(2, 15)}...`,
        createdAt: new Date().toISOString()
      };
      await saveEmailDomain(newDom);
      showBanner('success', `Domain ${cleanDom} registered as PENDING DNS verification.`);
      setDomainModalOpen(false);
      setNewDomName('');
      fetchData();
    } catch (e) {
      showBanner('error', 'Failed to register domain.');
    }
  };

  // Delete Domain
  const handleDeleteDomain = async (id: string, name: string) => {
    if (name === 'falco.com') {
      showBanner('error', 'Primary company domain falco.com cannot be deleted.');
      return;
    }
    if (!window.confirm(`Delete domain ${name} and all its MX routing configuration?`)) return;
    try {
      await deleteEmailDomain(id);
      showBanner('success', `Domain ${name} unregistered.`);
      fetchData();
    } catch (e) {
      showBanner('error', 'Action failed.');
    }
  };

  // Verify DNS simulation
  const handleVerifyDns = (dom: EmailDomain) => {
    setDnsVerifying(dom.id);
    setTimeout(async () => {
      try {
        const updated = { ...dom, status: 'active' as const };
        await saveEmailDomain(updated);
        showBanner('success', `DNS settings verified successfully! ${dom.name} is now ACTIVE.`);
        setDnsVerifying(null);
        fetchData();
      } catch (e) {
        setDnsVerifying(null);
        showBanner('error', 'DNS verification failed.');
      }
    }, 2000);
  };

  // Configure Autoresponder modal
  const openArModal = (email: string) => {
    const existing = autoresponders.find(ar => ar.email.toLowerCase() === email.toLowerCase());
    setArEmail(email);
    if (existing) {
      setArSubject(existing.subject);
      setArBody(existing.body);
      setArEnabled(existing.enabled);
    } else {
      setArSubject(`Re: Automated response regarding your email`);
      setArBody(`Hello,\n\nThank you for reaching out. This is an automated responder to confirm that I have received your email and will review it as soon as possible.\n\nRegards,\n${email.split('@')[0]}`);
      setArEnabled(true);
    }
    setArModalOpen(true);
  };

  const handleSaveAr = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const existing = autoresponders.find(ar => ar.email.toLowerCase() === arEmail.toLowerCase());
      const arData: Autoresponder = {
        id: existing?.id || `ar-${Math.random().toString(36).substr(2, 9)}`,
        email: arEmail,
        subject: arSubject,
        body: arBody,
        enabled: arEnabled,
        createdAt: existing?.createdAt || new Date().toISOString()
      };
      await saveAutoresponder(arData);
      showBanner('success', `Autoresponder saved successfully for ${arEmail}.`);
      setArModalOpen(false);
      fetchData();
    } catch (e) {
      showBanner('error', 'Failed to save autoresponder configuration.');
    }
  };

  // Webmail Composer send
  const handleSendWebmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeTo || !composeSubject) {
      showBanner('error', 'Recipient and subject are required fields.');
      return;
    }
    setSendingEmail(true);
    try {
      // Trigger core mail delivery engine!
      await sendMail(webmailAccount, composeTo.trim(), composeSubject, composeBody);
      showBanner('success', 'Email sent successfully.');
      setComposeOpen(false);
      setComposeTo('');
      setComposeSubject('');
      setComposeBody('');
      
      // Auto trigger simulated external reply if sent to a simulated external account!
      if (!composeTo.endsWith('@falco.com') && !composeTo.endsWith('@falco-connect.com')) {
        await autoSimulateContextReply(webmailAccount, composeTo, composeSubject, composeBody);
      }
      
      fetchData();
    } catch (err: any) {
      showBanner('error', err.message || 'SMTP delivery failed.');
    } finally {
      setSendingEmail(false);
    }
  };

  // Toggle Message Starred
  const handleToggleStar = async (msg: EmailMessage) => {
    try {
      const updated = { ...msg, starred: !msg.starred };
      await saveEmailMessage(updated);
      // Sync local UI quickly
      setMessages(messages.map(m => m.id === msg.id ? updated : m));
      if (selectedMessage?.id === msg.id) {
        setSelectedMessage(updated);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Mark Read/Unread
  const handleMarkRead = async (msg: EmailMessage, readState: boolean) => {
    try {
      const updated = { ...msg, read: readState };
      await saveEmailMessage(updated);
      setMessages(messages.map(m => m.id === msg.id ? updated : m));
    } catch (e) {
      console.error(e);
    }
  };

  // Delete message (Move to trash, or permanently delete if already in trash)
  const handleDeleteMessage = async (msg: EmailMessage) => {
    try {
      if (msg.folder === 'trash') {
        await deleteEmailMessage(msg.id);
        showBanner('success', 'Message permanently deleted.');
        setSelectedMessage(null);
      } else {
        const updated = { ...msg, folder: 'trash' as const };
        await saveEmailMessage(updated);
        showBanner('success', 'Message moved to Trash folder.');
        setSelectedMessage(null);
      }
      fetchData();
    } catch (e) {
      showBanner('error', 'Action failed.');
    }
  };

  // Empty Trash folder
  const handleEmptyTrash = async () => {
    if (!window.confirm('Are you sure you want to permanently empty all messages in the Trash folder for this mailbox?')) return;
    try {
      const trashMsgs = messages.filter(m => m.to === webmailAccount && m.folder === 'trash');
      for (const m of trashMsgs) {
        await deleteEmailMessage(m.id);
      }
      showBanner('success', 'Trash emptied.');
      fetchData();
    } catch (e) {
      showBanner('error', 'Action failed.');
    }
  };

  // Trigger External Email Simulation
  const handleInjectSimulatedEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simTo) {
      showBanner('error', 'Please choose a target mailbox.');
      return;
    }
    setSimulating(true);
    try {
      await simulateIncomingExternalEmail(simTo, simScenario as any);
      showBanner('success', `Simulated email delivered to ${simTo} successfully! Check your inbox.`);
      fetchData();
    } catch (e: any) {
      showBanner('error', e.message || 'Simulation failed.');
    } finally {
      setSimulating(false);
    }
  };

  // Filter accounts list
  const filteredAccounts = accounts.filter(acc => {
    if (!accountSearch) return true;
    const search = accountSearch.toLowerCase();
    return (
      acc.email.toLowerCase().includes(search) ||
      acc.username.toLowerCase().includes(search) ||
      (acc.employeeId && employees.find(e => e.id === acc.employeeId)?.firstName.toLowerCase().includes(search))
    );
  });

  // Filter logs list
  const filteredLogs = logs.filter(lg => {
    if (!logSearch) return true;
    const search = logSearch.toLowerCase();
    return (
      lg.sender.toLowerCase().includes(search) ||
      lg.recipient.toLowerCase().includes(search) ||
      lg.subject.toLowerCase().includes(search) ||
      (lg.details && lg.details.toLowerCase().includes(search))
    );
  });

  // Filter webmail messages
  const filteredWebmailMessages = messages
    .filter(m => {
      // Must belong to active webmail account and the correct folder
      const isRecipient = m.to.toLowerCase() === webmailAccount.toLowerCase();
      const isSender = m.from.toLowerCase() === webmailAccount.toLowerCase();
      
      if (webmailFolder === 'inbox') return isRecipient && m.folder === 'inbox';
      if (webmailFolder === 'sent') return isSender && m.folder === 'sent';
      if (webmailFolder === 'trash') return (isRecipient || isSender) && m.folder === 'trash';
      if (webmailFolder === 'drafts') return isSender && m.folder === 'drafts';
      return false;
    })
    .filter(m => {
      if (!webmailSearch) return true;
      const s = webmailSearch.toLowerCase();
      return (
        m.subject.toLowerCase().includes(s) ||
        m.body.toLowerCase().includes(s) ||
        m.from.toLowerCase().includes(s) ||
        (m.fromName && m.fromName.toLowerCase().includes(s))
      );
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Count unread in inbox
  const unreadCount = messages.filter(m => m.to.toLowerCase() === webmailAccount.toLowerCase() && m.folder === 'inbox' && !m.read).length;

  // Format File Size
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 KB';
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  // Overall Disk Stats
  const totalDiskUsed = accounts.reduce((acc, curr) => acc + curr.usedBytes, 0);

  return (
    <div className="min-h-screen bg-slate-50 font-sans p-6">
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] font-semibold rounded uppercase tracking-wider">Enterprise Hosting</span>
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-semibold rounded uppercase tracking-wider">cPanel Integration</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Mail className="h-6 w-6 text-indigo-600" />
            cPanel Email Hosting & Webmail
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Build and manage corporate employee mailboxes on custom company domains. Includes forwarding rules, SPF/DKIM verification, and built-in Roundcube-style Webmail client.
          </p>
        </div>
        
        {/* Quick action: SSO to Webmail or Simulation Tools & Logout */}
        <div className="mt-4 md:mt-0 flex flex-wrap items-center gap-3">
          <div className="bg-slate-100 border border-slate-200 px-3.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-semibold text-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Logged in: {user?.email}</span>
            <span className="text-[10px] uppercase font-bold text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
              {user?.role === 'super_admin' ? 'Admin' : 'User'}
            </span>
          </div>

          <button
            onClick={() => { setActiveTab('webmail'); setSelectedMessage(null); }}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg shadow-sm transition-all duration-200 border cursor-pointer ${
              activeTab === 'webmail' 
                ? 'bg-slate-900 text-white border-slate-900' 
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Inbox className="h-4 w-4" />
            Launch Webmail
            {unreadCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-1">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={logout}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-white text-rose-600 border border-rose-100 hover:bg-rose-50/50 rounded-lg shadow-sm transition-all duration-200 cursor-pointer"
          >
            <Lock className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Banner Notifications */}
      {statusMessage && (
        <div className={`p-4 rounded-xl mb-6 flex items-start gap-3 border shadow-sm animate-fade-in ${
          statusMessage.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
            : 'bg-rose-50 text-rose-800 border-rose-200'
        }`}>
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="text-sm font-semibold capitalize">{statusMessage.type}!</p>
            <p className="text-xs text-opacity-90">{statusMessage.text}</p>
          </div>
        </div>
      )}

      {/* Dashboard Overview Cards */}
      {activeTab !== 'webmail' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Registered Domains</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-1">{domains.length}</h3>
              <p className="text-xs text-indigo-600 font-medium mt-1.5 flex items-center gap-1">
                <span>Active: {domains.filter(d => d.status === 'active').length}</span>
                <span className="text-slate-300">|</span>
                <span className="text-amber-600">Pending: {domains.filter(d => d.status === 'pending').length}</span>
              </p>
            </div>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Settings className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Active Mailboxes</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-1">
                {accounts.filter(a => !a.suspended).length}
                <span className="text-xs text-slate-400 font-normal"> / {accounts.length} total</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1.5">
                Linked to {accounts.filter(a => a.employeeId).length} core employees
              </p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <Mail className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Mail Forwarders</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-1">{forwarders.length}</h3>
              <p className="text-xs text-slate-500 mt-1.5">
                Aliases routing to local/external emails
              </p>
            </div>
            <div className="p-3 bg-violet-50 text-violet-600 rounded-xl">
              <RefreshCw className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Disk Storage</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-1">{formatSize(totalDiskUsed)}</h3>
              <div className="flex items-center gap-1.5 mt-2">
                <div className="w-24 bg-slate-100 rounded-full h-1.5">
                  <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: '45%' }}></div>
                </div>
                <span className="text-[10px] text-slate-500 font-medium">45% server aggregate</span>
              </div>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
              <HardDrive className="h-6 w-6" />
            </div>
          </div>
        </div>
      )}

      {/* Main Container Layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        
        {/* Navigation Tabs Bar */}
        <div className="w-full lg:w-60 shrink-0 bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm flex lg:flex-col gap-1 overflow-x-auto">
          <p className="hidden lg:block text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2 mt-1">Hosting Console</p>
          <button
            onClick={() => setActiveTab('accounts')}
            className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer shrink-0 ${
              activeTab === 'accounts' 
                ? 'bg-indigo-50 text-indigo-700' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <User className="h-4 w-4" />
            Email Accounts
          </button>

          <button
            onClick={() => setActiveTab('forwarders')}
            className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer shrink-0 ${
              activeTab === 'forwarders' 
                ? 'bg-indigo-50 text-indigo-700' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <RefreshCw className="h-4 w-4" />
            Forwarders
          </button>

          <button
            onClick={() => setActiveTab('autoresponders')}
            className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer shrink-0 ${
              activeTab === 'autoresponders' 
                ? 'bg-indigo-50 text-indigo-700' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <FileText className="h-4 w-4" />
            Autoresponders
          </button>

          <button
            onClick={() => setActiveTab('domains')}
            className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer shrink-0 ${
              activeTab === 'domains' 
                ? 'bg-indigo-50 text-indigo-700' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Settings className="h-4 w-4" />
            Domains & DNS
          </button>

          <button
            onClick={() => setActiveTab('logs')}
            className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer shrink-0 ${
              activeTab === 'logs' 
                ? 'bg-indigo-50 text-indigo-700' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Activity className="h-4 w-4" />
            Mail Delivery Logs
          </button>

          <div className="h-px bg-slate-150 my-2 hidden lg:block" />

          <p className="hidden lg:block text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">Webmail Client</p>
          <button
            onClick={() => { setActiveTab('webmail'); setSelectedMessage(null); }}
            className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer shrink-0 ${
              activeTab === 'webmail' 
                ? 'bg-slate-900 text-white' 
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Inbox className="h-4 w-4" />
            Roundcube Webmail
            {unreadCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-auto">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Dynamic Display Panels */}
        <div className="flex-1 w-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden min-h-[500px]">
          
          {loading ? (
            <div className="flex flex-col items-center justify-center p-16">
              <div className="animate-spin rounded-full h-10 w-10 border-3 border-indigo-200 border-t-indigo-600 mb-4" />
              <p className="text-sm text-slate-500 font-medium">Fetching hosting records...</p>
            </div>
          ) : (
            <>
              {/* TAB 1: EMAIL ACCOUNTS */}
              {activeTab === 'accounts' && (
                <div className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                      <h2 className="text-lg font-bold text-slate-950 flex items-center gap-1.5">
                        <User className="h-5 w-5 text-indigo-600" />
                        Email Accounts
                      </h2>
                      <p className="text-xs text-slate-500">Configure corporate email addresses, reset security passwords, and assign quotas.</p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search accounts..."
                          value={accountSearch}
                          onChange={(e) => setAccountSearch(e.target.value)}
                          className="pl-9 pr-4 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none w-56 bg-slate-50"
                        />
                      </div>
                      <button
                        onClick={() => setAccountModalOpen(true)}
                        className="bg-indigo-600 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-indigo-700 transition shadow-sm cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        Add Account
                      </button>
                    </div>
                  </div>

                  {/* Accounts Table */}
                  {filteredAccounts.length === 0 ? (
                    <div className="p-12 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                      <Mail className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm font-semibold text-slate-600">No email accounts found</p>
                      <p className="text-xs text-slate-400 mt-1">Try refining your search or add a new custom email address.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                            <th className="p-4">Email Address</th>
                            <th className="p-4">Linked Employee</th>
                            <th className="p-4">Storage Usage</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {filteredAccounts.map((acc) => {
                            const emp = employees.find(e => e.id === acc.employeeId);
                            const usedMB = acc.usedBytes / (1024 * 1024);
                            const quotaLimit = acc.quotaMB;
                            const isUnlimited = quotaLimit === -1;
                            const percentage = isUnlimited ? 0 : Math.min(100, (usedMB / quotaLimit) * 100);

                            return (
                              <tr key={acc.id} className="hover:bg-slate-50/50 transition">
                                <td className="p-4 font-semibold text-slate-900">
                                  <div className="flex items-center gap-2">
                                    <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-md">
                                      <Mail className="h-4 w-4" />
                                    </span>
                                    <div>
                                      <span>{acc.email}</span>
                                      <p className="text-[10px] text-slate-400 font-medium">Password: {acc.password ? '• • • • • •' : 'None'}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-4 text-slate-500">
                                  {emp ? (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-medium text-[10px]">
                                      <User className="h-3 w-3 text-slate-500" />
                                      {emp.firstName} {emp.lastName}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px]">System Account</span>
                                  )}
                                </td>
                                <td className="p-4">
                                  <div className="flex flex-col gap-1 w-44">
                                    <div className="flex justify-between text-[10px] text-slate-500 font-medium">
                                      <span>{usedMB.toFixed(1)} MB</span>
                                      <span>{isUnlimited ? 'Unlimited' : `${quotaLimit} MB`}</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                      <div 
                                        className={`h-1.5 rounded-full ${
                                          percentage > 90 ? 'bg-rose-500' : percentage > 75 ? 'bg-amber-500' : 'bg-indigo-600'
                                        }`}
                                        style={{ width: `${isUnlimited ? 5 : percentage}%` }}
                                      />
                                    </div>
                                  </div>
                                </td>
                                <td className="p-4">
                                  {acc.suspended ? (
                                    <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-full font-semibold text-[10px] tracking-wide inline-flex items-center gap-1">
                                      <BadgeAlert className="h-3 w-3" /> Suspended
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-semibold text-[10px] tracking-wide inline-flex items-center gap-1">
                                      <CheckCircle className="h-3 w-3" /> Active
                                    </span>
                                  )}
                                </td>
                                <td className="p-4 text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    {/* Webmail quick login */}
                                    <button
                                      onClick={() => {
                                        setWebmailAccount(acc.email);
                                        setActiveTab('webmail');
                                        setSelectedMessage(null);
                                      }}
                                      title="Access Webmail"
                                      className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition cursor-pointer"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                    </button>

                                    {/* Autoresponder */}
                                    <button
                                      onClick={() => openArModal(acc.email)}
                                      title="Autoresponder"
                                      className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition cursor-pointer"
                                    >
                                      <FileText className="h-3.5 w-3.5" />
                                    </button>

                                    {/* Change Password */}
                                    <button
                                      onClick={() => {
                                        setSelectedAccount(acc);
                                        setPasswordModalOpen(true);
                                      }}
                                      title="Change Password"
                                      className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition cursor-pointer"
                                    >
                                      <Key className="h-3.5 w-3.5" />
                                    </button>

                                    {/* Change Quota */}
                                    <button
                                      onClick={() => {
                                        setSelectedAccount(acc);
                                        setEditQuotaVal(acc.quotaMB);
                                        setQuotaModalOpen(true);
                                      }}
                                      title="Change Quota"
                                      className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-md transition cursor-pointer"
                                    >
                                      <HardDrive className="h-3.5 w-3.5" />
                                    </button>

                                    {/* Suspend Toggle */}
                                    <button
                                      onClick={() => handleToggleSuspend(acc)}
                                      title={acc.suspended ? 'Activate Account' : 'Suspend Account'}
                                      className={`p-1.5 rounded-md transition cursor-pointer ${
                                        acc.suspended 
                                          ? 'text-emerald-600 hover:bg-emerald-50' 
                                          : 'text-amber-600 hover:bg-amber-50'
                                      }`}
                                    >
                                      <Sliders className="h-3.5 w-3.5" />
                                    </button>

                                    {/* Delete */}
                                    <button
                                      onClick={() => handleDeleteAccount(acc.id, acc.email)}
                                      title="Delete Account"
                                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Simulation Helper Panel for quick email testing */}
                  <div className="mt-8 pt-6 border-t border-slate-100 bg-indigo-50/40 p-5 rounded-xl border border-indigo-100">
                    <div className="flex items-start gap-3">
                      <Sparkles className="h-5 w-5 text-indigo-600 mt-1 shrink-0" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">Simulate Incoming Corporate Emails</h4>
                        <p className="text-xs text-slate-500 mt-0.5">Need to verify if SPF checks, routing, Webmail, forwarders, and autoresponders are working properly? Generate a realistic email to test your mailboxes immediately!</p>
                        
                        <form onSubmit={handleInjectSimulatedEmail} className="mt-4 flex flex-wrap items-center gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Target Mailbox</label>
                            <select
                              value={simTo}
                              onChange={(e) => setSimTo(e.target.value)}
                              className="bg-white border border-slate-200 text-xs px-2 py-1.5 rounded-lg focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                              required
                            >
                              <option value="">-- Choose recipient --</option>
                              {accounts.map(a => (
                                <option key={a.id} value={a.email}>{a.email}</option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase">Mail Scenario</label>
                            <select
                              value={simScenario}
                              onChange={(e) => setSimScenario(e.target.value)}
                              className="bg-white border border-slate-200 text-xs px-2 py-1.5 rounded-lg focus:outline-indigo-500 focus:ring-1 focus:ring-indigo-500"
                            >
                              <option value="sales_inquiry">📊 B2B Sales RFQ (Vertex Solutions)</option>
                              <option value="client_complaint">⚠️ Client Bug Report (Globex VP)</option>
                              <option value="hr_candidate">💼 Job Application (fatima.siddiqui@gmail.com)</option>
                              <option value="system_alert">🚨 Firewall Login Alert (Cron-Daemon)</option>
                              <option value="ceo_urgent">⚡ CEO Urgent Memo (Zulqarnain)</option>
                            </select>
                          </div>

                          <button
                            type="submit"
                            disabled={simulating || !simTo}
                            className="bg-slate-900 hover:bg-slate-850 text-white text-xs font-semibold px-4 py-2 mt-4 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50 transition cursor-pointer"
                          >
                            {simulating ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Terminal className="h-3.5 w-3.5 text-indigo-400" />
                            )}
                            Deliver Simulated SMTP Mail
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: EMAIL FORWARDERS */}
              {activeTab === 'forwarders' && (
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-lg font-bold text-slate-950 flex items-center gap-1.5">
                        <RefreshCw className="h-5 w-5 text-indigo-600" />
                        Email Forwarders
                      </h2>
                      <p className="text-xs text-slate-500">Redirect copies of all incoming emails from one domain address to another local or external inbox.</p>
                    </div>

                    <button
                      onClick={() => setForwarderModalOpen(true)}
                      className="bg-indigo-600 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-indigo-700 transition shadow-sm cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      Add Forwarder
                    </button>
                  </div>

                  {forwarders.length === 0 ? (
                    <div className="p-12 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                      <RefreshCw className="h-10 w-10 text-slate-300 mx-auto mb-3 animate-spin-slow" />
                      <p className="text-sm font-semibold text-slate-600">No email forwarding rules configured</p>
                      <p className="text-xs text-slate-400 mt-1">Setup forwarding rules like info@yourcompany.com -&gt; yourpersonal@gmail.com.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                            <th className="p-4">Source Address (Alias)</th>
                            <th className="p-4">Forward To (Destination)</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {forwarders.map((fwd) => (
                            <tr key={fwd.id} className="hover:bg-slate-50/50 transition">
                              <td className="p-4 font-semibold text-indigo-700 flex items-center gap-2">
                                <span className="p-1 bg-indigo-50 text-indigo-600 rounded">
                                  <Mail className="h-3.5 w-3.5" />
                                </span>
                                {fwd.source}
                              </td>
                              <td className="p-4 font-medium text-slate-700">
                                <div className="flex items-center gap-1 text-slate-600">
                                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                  <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-semibold text-[10px]">
                                    {fwd.destination}
                                  </span>
                                </div>
                              </td>
                              <td className="p-4">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-md font-bold text-[10px] border border-emerald-200">
                                  Active Relay
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <button
                                  onClick={() => handleDeleteForwarder(fwd.id, fwd.source, fwd.destination)}
                                  className="text-slate-400 hover:text-rose-600 p-1.5 rounded-md hover:bg-rose-50 transition cursor-pointer"
                                  title="Delete Forwarding Rule"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: AUTORESPONDERS */}
              {activeTab === 'autoresponders' && (
                <div className="p-6">
                  <div className="mb-6">
                    <h2 className="text-lg font-bold text-slate-950 flex items-center gap-1.5">
                      <FileText className="h-5 w-5 text-indigo-600" />
                      Email Autoresponders
                    </h2>
                    <p className="text-xs text-slate-500">Create automated out-of-office replies or acknowledgement messages for any mailbox.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* List of accounts with active autoresponders */}
                    <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                      <div className="bg-slate-50 p-3.5 border-b border-slate-200">
                        <h4 className="text-xs font-bold text-slate-700 uppercase">Mailbox Autoresponder Registry</h4>
                      </div>
                      <div className="divide-y divide-slate-100 max-h-[350px] overflow-y-auto">
                        {accounts.map(acc => {
                          const hasAr = autoresponders.find(ar => ar.email.toLowerCase() === acc.email.toLowerCase());
                          return (
                            <div key={acc.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition">
                              <div>
                                <p className="text-xs font-bold text-slate-800">{acc.email}</p>
                                {hasAr ? (
                                  <p className="text-[10px] text-emerald-600 font-semibold mt-0.5 flex items-center gap-1">
                                    <CheckCircle className="h-3 w-3" /> Autoresponder Enabled
                                  </p>
                                ) : (
                                  <p className="text-[10px] text-slate-400 font-medium mt-0.5">Inactive / Out of Office disabled</p>
                                )}
                              </div>
                              <button
                                onClick={() => openArModal(acc.email)}
                                className={`text-[10px] font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                                  hasAr 
                                    ? 'bg-slate-950 text-white border-slate-950' 
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                {hasAr ? 'Configure' : 'Setup Rule'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Info Card */}
                    <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
                      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1">
                        <Info className="h-4 w-4 text-indigo-500" />
                        How Autoresponders Work
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        When an autoresponder is configured for an email account:
                      </p>
                      <ul className="list-disc list-inside text-xs text-slate-600 space-y-1.5 mt-2 ml-1">
                        <li>The server detects incoming mail directed to the address.</li>
                        <li>It immediately queues an automatic reply using the templates defined below.</li>
                        <li>Autoresponders are completely rate-limited to avoid email infinite-loops.</li>
                        <li>Useful for HR vacancy notifications, customer receipt confirmations, and vacation alerts.</li>
                      </ul>

                      <div className="mt-5 p-3.5 bg-indigo-50 border border-indigo-100 rounded-lg text-xs text-indigo-800">
                        <p className="font-semibold">Pro Tip:</p>
                        <p className="text-[11px] text-opacity-90 mt-0.5">We pre-configured an active autoresponder for <span className="font-bold">hr@falco.com</span>. Any email sent to HR will receive an instant acknowledgement reply!</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: DOMAINS & DNS */}
              {activeTab === 'domains' && (
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-lg font-bold text-slate-950 flex items-center gap-1.5">
                        <Settings className="h-5 w-5 text-indigo-600" />
                        Domains & DNS Manager
                      </h2>
                      <p className="text-xs text-slate-500">Configure your custom company domains and access the DNS instruction tables required for mail routing.</p>
                    </div>

                    <button
                      onClick={() => setDomainModalOpen(true)}
                      className="bg-indigo-600 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-indigo-700 transition shadow-sm cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      Add Custom Domain
                    </button>
                  </div>

                  {domains.length === 0 ? (
                    <div className="p-12 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                      <Settings className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm font-semibold text-slate-600">No domains configured</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {domains.map((dom) => (
                        <div key={dom.id} className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                          {/* Domain Header bar */}
                          <div className="bg-slate-50 px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200">
                            <div>
                              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                                {dom.name}
                                {dom.status === 'active' ? (
                                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded-md">ACTIVE</span>
                                ) : (
                                  <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-bold rounded-md">PENDING DNS SETUP</span>
                                )}
                              </h3>
                              <p className="text-[10px] text-slate-400 font-medium">Registered: {new Date(dom.createdAt).toLocaleDateString()}</p>
                            </div>

                            <div className="flex items-center gap-2">
                              {dom.status === 'pending' && (
                                <button
                                  onClick={() => handleVerifyDns(dom)}
                                  disabled={dnsVerifying === dom.id}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 disabled:opacity-50 shadow-sm cursor-pointer"
                                >
                                  {dnsVerifying === dom.id ? (
                                    <RefreshCw className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <CheckCircle className="h-3.5 w-3.5" />
                                  )}
                                  Verify DNS Records
                                </button>
                              )}
                              {dom.name !== 'falco.com' && (
                                <button
                                  onClick={() => handleDeleteDomain(dom.id, dom.name)}
                                  className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 border border-slate-200 transition cursor-pointer"
                                  title="Remove Domain"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* DNS Instructions Block */}
                          <div className="p-5">
                            <p className="text-[11px] text-slate-500 mb-3 flex items-center gap-1">
                              <Info className="h-3.5 w-3.5 text-indigo-500" />
                              To allow receiving and sending emails properly through our mail server for domain <span className="font-semibold text-slate-700">{dom.name}</span>, please configure the following records with your Domain Registrar (Namecheap, GoDaddy, Cloudflare, etc.):
                            </p>

                            <div className="space-y-3">
                              {/* MX Record */}
                              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                                <div className="font-bold text-slate-700">MX (Mail Exchange)</div>
                                <div className="text-slate-500">Host: <code className="bg-slate-100 px-1 py-0.5 font-mono text-[11px]">@</code></div>
                                <div className="text-slate-500 md:col-span-2">Value: <code className="bg-slate-100 px-1 py-0.5 font-mono text-[11px] break-all">{dom.mxRecord} (Priority: 10)</code></div>
                              </div>

                              {/* SPF Record */}
                              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                                <div className="font-bold text-slate-700">TXT (SPF Rule)</div>
                                <div className="text-slate-500">Host: <code className="bg-slate-100 px-1 py-0.5 font-mono text-[11px]">@</code></div>
                                <div className="text-slate-500 md:col-span-2">Value: <code className="bg-slate-100 px-1 py-0.5 font-mono text-[11px] break-all">{dom.spfRecord}</code></div>
                              </div>

                              {/* DKIM Record */}
                              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                                <div className="font-bold text-slate-700">TXT (DKIM Key)</div>
                                <div className="text-slate-500">Host: <code className="bg-slate-100 px-1 py-0.5 font-mono text-[11px]">default._domainkey</code></div>
                                <div className="text-slate-500 md:col-span-2">Value: <code className="bg-slate-100 px-1 py-0.5 font-mono text-[11px] break-all">{dom.dkimRecord}</code></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: MAIL LOGS */}
              {activeTab === 'logs' && (
                <div className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                      <h2 className="text-lg font-bold text-slate-950 flex items-center gap-1.5">
                        <Activity className="h-5 w-5 text-indigo-600" />
                        Mail Delivery Logs
                      </h2>
                      <p className="text-xs text-slate-500">Audit trace of SMTP connections, successful handovers, forwarding loops, and spam filter activity.</p>
                    </div>

                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search logs (sender, recipient, subject...)"
                        value={logSearch}
                        onChange={(e) => setLogSearch(e.target.value)}
                        className="pl-9 pr-4 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none w-72 bg-slate-50"
                      />
                    </div>
                  </div>

                  {filteredLogs.length === 0 ? (
                    <div className="p-12 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                      <Terminal className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm font-semibold text-slate-600">No log entries matched</p>
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                      <div className="overflow-x-auto max-h-[450px] overflow-y-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 sticky top-0 z-10">
                            <tr>
                              <th className="p-3">Time</th>
                              <th className="p-3">From Sender</th>
                              <th className="p-3">To Recipient</th>
                              <th className="p-3">Subject</th>
                              <th className="p-3">Event Status</th>
                              <th className="p-3">Size</th>
                              <th className="p-3">MTA System Details</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono text-[11px] text-slate-600">
                            {filteredLogs.map((lg) => (
                              <tr key={lg.id} className="hover:bg-slate-50/50 transition">
                                <td className="p-3 whitespace-nowrap text-slate-400">
                                  {new Date(lg.timestamp).toLocaleTimeString()}
                                </td>
                                <td className="p-3 font-semibold text-slate-700 truncate max-w-xs" title={lg.sender}>
                                  {lg.sender}
                                </td>
                                <td className="p-3 font-semibold text-indigo-600 truncate max-w-xs" title={lg.recipient}>
                                  {lg.recipient}
                                </td>
                                <td className="p-3 truncate max-w-xs text-slate-600 font-sans" title={lg.subject}>
                                  {lg.subject}
                                </td>
                                <td className="p-3">
                                  <span className={`px-2 py-0.5 rounded-full font-semibold text-[9px] tracking-wide inline-block uppercase ${
                                    lg.status === 'delivered' 
                                      ? 'bg-emerald-100 text-emerald-800' 
                                      : lg.status === 'forwarded'
                                      ? 'bg-blue-100 text-blue-800'
                                      : lg.status === 'failed'
                                      ? 'bg-red-100 text-red-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {lg.status}
                                  </span>
                                </td>
                                <td className="p-3 text-slate-400">
                                  {lg.sizeBytes > 0 ? formatSize(lg.sizeBytes) : '-'}
                                </td>
                                <td className="p-3 text-[10px] text-slate-500 font-sans max-w-sm" title={lg.details}>
                                  {lg.details || 'N/A'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: INTEGRATED WEBMAIL CLIENT (ROUNDCUBE STYLE) */}
              {activeTab === 'webmail' && (
                <div className="flex flex-col h-[650px] bg-slate-900 text-slate-100">
                  
                  {/* Webmail client bar */}
                  <div className="bg-slate-950 px-5 py-3 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="bg-indigo-600 p-1.5 rounded text-white flex items-center justify-center shrink-0">
                        <Inbox className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-white tracking-wider uppercase flex items-center gap-1.5">
                          Roundcube Webmail
                          <span className="px-1.5 py-0.5 bg-slate-800 text-indigo-400 rounded text-[9px] lowercase font-mono">v1.6.4</span>
                        </h3>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">Falco Mail Server Connection Secured via SSL</p>
                      </div>
                    </div>

                    {/* Account Selector */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 uppercase font-bold">Mailbox:</span>
                      <select
                        value={webmailAccount}
                        onChange={(e) => {
                          setWebmailAccount(e.target.value);
                          setSelectedMessage(null);
                        }}
                        className="bg-slate-800 border border-slate-700 text-xs px-2 py-1.5 rounded text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
                      >
                        {accounts.map((acc) => (
                          <option key={acc.id} value={acc.email}>{acc.email} {acc.suspended ? '(Suspended)' : ''}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Webmail Main Area */}
                  <div className="flex-1 flex overflow-hidden">
                    
                    {/* Webmail Sidebar */}
                    <div className="w-48 bg-slate-950 border-r border-slate-800/80 p-3 flex flex-col justify-between shrink-0">
                      <div className="space-y-1.5">
                        <button
                          onClick={() => { setComposeOpen(true); setComposeTo(''); setComposeSubject(''); setComposeBody(''); }}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-2 px-3 rounded flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
                        >
                          <Plus className="h-4 w-4" />
                          Compose Mail
                        </button>

                        <div className="h-px bg-slate-800 my-3" />

                        <button
                          onClick={() => { setWebmailFolder('inbox'); setSelectedMessage(null); }}
                          className={`w-full text-left px-3 py-1.5 rounded text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                            webmailFolder === 'inbox' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Inbox className="h-3.5 w-3.5" /> Inbox
                          </span>
                          {unreadCount > 0 && (
                            <span className="bg-indigo-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{unreadCount}</span>
                          )}
                        </button>

                        <button
                          onClick={() => { setWebmailFolder('sent'); setSelectedMessage(null); }}
                          className={`w-full text-left px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                            webmailFolder === 'sent' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                          }`}
                        >
                          <Send className="h-3.5 w-3.5" /> Sent
                        </button>

                        <button
                          onClick={() => { setWebmailFolder('drafts'); setSelectedMessage(null); }}
                          className={`w-full text-left px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                            webmailFolder === 'drafts' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                          }`}
                        >
                          <FileText className="h-3.5 w-3.5" /> Drafts
                        </button>

                        <button
                          onClick={() => { setWebmailFolder('trash'); setSelectedMessage(null); }}
                          className={`w-full text-left px-3 py-1.5 rounded text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                            webmailFolder === 'trash' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Trash2 className="h-3.5 w-3.5" /> Trash
                          </span>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleEmptyTrash(); }}
                            title="Empty Trash" 
                            className="text-slate-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </button>
                      </div>

                      {/* Server indicators */}
                      <div className="bg-slate-900/50 p-2 rounded border border-slate-800 text-[10px] text-slate-400 font-mono space-y-1">
                        <div className="flex justify-between">
                          <span>SMTP SSL</span>
                          <span className="text-emerald-500 font-bold">ONLINE</span>
                        </div>
                        <div className="flex justify-between">
                          <span>IMAP 993</span>
                          <span className="text-emerald-500 font-bold">ONLINE</span>
                        </div>
                      </div>
                    </div>

                    {/* Webmail Message List column */}
                    <div className="w-80 border-r border-slate-800 bg-slate-900 flex flex-col shrink-0">
                      
                      {/* Message list header search */}
                      <div className="p-3 border-b border-slate-800 flex items-center gap-1 bg-slate-950/40">
                        <div className="relative flex-1">
                          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                          <input
                            type="text"
                            placeholder="Search mail..."
                            value={webmailSearch}
                            onChange={(e) => setWebmailSearch(e.target.value)}
                            className="w-full bg-slate-850 border border-slate-750 pl-8 pr-3 py-1.5 rounded text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-slate-800 placeholder-slate-500"
                          />
                        </div>
                      </div>

                      {/* List of Messages */}
                      <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
                        {filteredWebmailMessages.length === 0 ? (
                          <div className="p-10 text-center text-slate-500">
                            <Inbox className="h-8 w-8 text-slate-700 mx-auto mb-2" />
                            <p className="text-xs font-semibold">No emails in {webmailFolder}</p>
                          </div>
                        ) : (
                          filteredWebmailMessages.map((msg) => {
                            const isSelected = selectedMessage?.id === msg.id;
                            const isIncoming = msg.folder === 'inbox' || msg.folder === 'trash';
                            const displaySender = isIncoming ? (msg.fromName || msg.from) : `To: ${msg.to}`;

                            return (
                              <div
                                key={msg.id}
                                onClick={async () => {
                                  setSelectedMessage(msg);
                                  if (!msg.read) {
                                    await handleMarkRead(msg, true);
                                  }
                                }}
                                className={`p-3 cursor-pointer flex flex-col gap-1.5 transition ${
                                  isSelected 
                                    ? 'bg-slate-800' 
                                    : !msg.read 
                                    ? 'bg-slate-850/50 hover:bg-slate-800/30' 
                                    : 'hover:bg-slate-800/30'
                                }`}
                              >
                                <div className="flex justify-between items-start">
                                  <span className={`text-xs truncate max-w-[140px] ${!msg.read ? 'text-white font-bold' : 'text-slate-300 font-semibold'}`}>
                                    {displaySender}
                                  </span>
                                  <div className="flex items-center gap-1 text-[10px] text-slate-500 font-mono shrink-0">
                                    <span>{new Date(msg.date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}</span>
                                    {!msg.read && (
                                      <span className="w-2 h-2 bg-indigo-500 rounded-full inline-block shrink-0 ml-1" />
                                    )}
                                  </div>
                                </div>
                                
                                <div className="text-[11px] text-slate-200 font-bold truncate">
                                  {msg.subject || '(No Subject)'}
                                </div>
                                <div className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                                  {msg.body}
                                </div>

                                <div className="flex justify-between items-center mt-1">
                                  <span className="text-[9px] text-slate-500 font-mono">
                                    {formatSize(msg.sizeBytes)}
                                  </span>
                                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                    <button 
                                      onClick={() => handleToggleStar(msg)}
                                      className="text-slate-500 hover:text-amber-400 p-1 rounded hover:bg-slate-700/50"
                                    >
                                      <Star className={`h-3 w-3 ${msg.starred ? 'fill-amber-400 text-amber-400' : ''}`} />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteMessage(msg)}
                                      className="text-slate-500 hover:text-rose-400 p-1 rounded hover:bg-slate-700/50"
                                      title="Delete Mail"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Webmail Reading Pane column */}
                    <div className="flex-1 bg-slate-950 flex flex-col overflow-hidden">
                      {selectedMessage ? (
                        <div className="flex-1 flex flex-col overflow-hidden">
                          {/* Pane Header */}
                          <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                            <div>
                              <h2 className="text-sm font-bold text-white">{selectedMessage.subject || '(No Subject)'}</h2>
                              <div className="flex flex-col gap-0.5 mt-1 text-[11px] text-slate-400">
                                <p><span className="text-slate-500">From:</span> <span className="text-indigo-400 font-semibold">{selectedMessage.fromName}</span> &lt;{selectedMessage.from}&gt;</p>
                                <p><span className="text-slate-500">To:</span> {selectedMessage.to}</p>
                                <p><span className="text-slate-500">Date:</span> {new Date(selectedMessage.date).toUTCString()}</p>
                              </div>
                            </div>

                            <div className="flex gap-1">
                              <button
                                onClick={() => {
                                  setComposeTo(selectedMessage.from);
                                  setComposeSubject(selectedMessage.subject.startsWith('Re:') ? selectedMessage.subject : `Re: ${selectedMessage.subject}`);
                                  setComposeBody(`\n\nOn ${new Date(selectedMessage.date).toLocaleDateString()}, ${selectedMessage.fromName || selectedMessage.from} wrote:\n> ${selectedMessage.body.replace(/\n/g, '\n> ')}`);
                                  setComposeOpen(true);
                                }}
                                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-1.5 rounded flex items-center gap-1.5 cursor-pointer transition"
                              >
                                <CornerUpLeft className="h-3.5 w-3.5 text-indigo-400" />
                                Reply
                              </button>
                              <button
                                onClick={() => handleDeleteMessage(selectedMessage)}
                                className="bg-slate-800 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 text-xs font-semibold p-1.5 rounded cursor-pointer transition border border-transparent hover:border-rose-900/40"
                                title="Delete"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Pane Body */}
                          <div className="flex-1 p-6 overflow-y-auto bg-slate-950 text-slate-200 font-sans text-xs leading-relaxed whitespace-pre-wrap max-w-4xl selection:bg-indigo-600/50">
                            {selectedMessage.body}
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-slate-500 bg-slate-950">
                          <Mail className="h-12 w-12 text-slate-800 mb-3" />
                          <p className="text-xs font-semibold text-slate-400">Roundcube Webmail Core</p>
                          <p className="text-[10px] text-slate-600 mt-1">Select an email from the left list to read its contents.</p>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              )}

            </>
          )}

        </div>
      </div>

      {/* MODAL 1: ADD MAILBOX */}
      {accountModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-slate-200 overflow-hidden animate-zoom-in">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-indigo-600" />
                Create Email Account (cPanel)
              </h3>
              <button onClick={() => setAccountModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <form onSubmit={handleCreateAccount} className="p-5 space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Email Address</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="e.g. john"
                    value={newAccUsername}
                    onChange={(e) => setNewAccUsername(e.target.value)}
                    required
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="text-xs text-slate-400 font-bold">@</span>
                  <select
                    value={newAccDomain}
                    onChange={(e) => setNewAccDomain(e.target.value)}
                    className="border border-slate-200 rounded-lg px-2 py-2 text-xs focus:ring-1 focus:ring-indigo-500 bg-slate-50 font-semibold"
                  >
                    {domains.filter(d => d.status === 'active').map(d => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Account Password</label>
                <input
                  type="text"
                  placeholder="Password123!"
                  value={newAccPassword}
                  onChange={(e) => setNewAccPassword(e.target.value)}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setNewAccPassword(`FC_Pass_${Math.random().toString(36).substring(2, 10)}!`)}
                  className="text-[10px] text-indigo-600 hover:underline font-bold text-left mt-0.5"
                >
                  Generate Strong Password
                </button>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Mailbox Quota (MB)</label>
                <select
                  value={newAccQuota}
                  onChange={(e) => setNewAccQuota(Number(e.target.value))}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white"
                >
                  <option value={250}>250 MB</option>
                  <option value={512}>512 MB</option>
                  <option value={1024}>1024 MB (1 GB)</option>
                  <option value={2048}>2048 MB (2 GB)</option>
                  <option value={-1}>Unlimited</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Assign to Employee (Optional)</label>
                <select
                  value={newAccEmployeeId}
                  onChange={(e) => setNewAccEmployeeId(e.target.value)}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white"
                >
                  <option value="">-- Do not link --</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.department})</option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAccountModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
                >
                  Create Mailbox
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD FORWARDER */}
      {forwarderModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-slate-200 overflow-hidden animate-zoom-in">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-indigo-600" />
                Create Email Forwarder (cPanel)
              </h3>
              <button onClick={() => setForwarderModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <form onSubmit={handleCreateForwarder} className="p-5 space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Forward From (Alias)</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="e.g. info"
                    value={newFwdSource}
                    onChange={(e) => setNewFwdSource(e.target.value)}
                    required
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                  <span className="text-xs text-slate-400 font-bold">@</span>
                  <select
                    value={newFwdSourceDomain}
                    onChange={(e) => setNewFwdSourceDomain(e.target.value)}
                    className="border border-slate-200 rounded-lg px-2 py-2 text-xs focus:ring-1 focus:ring-indigo-500 bg-slate-50 font-semibold"
                  >
                    {domains.filter(d => d.status === 'active').map(d => (
                      <option key={d.id} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Forward To (Destination Inbox)</label>
                <input
                  type="email"
                  placeholder="e.g. mbakkar302@gmail.com"
                  value={newFwdDest}
                  onChange={(e) => setNewFwdDest(e.target.value)}
                  required
                  className="border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
                <p className="text-[9px] text-slate-400 leading-normal mt-0.5">Can be any valid internal mailbox or an external address (Gmail, Outlook, Yahoo etc.).</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setForwarderModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
                >
                  Add Forwarder Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD DOMAIN */}
      {domainModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-slate-200 overflow-hidden animate-zoom-in">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-indigo-600" />
                Register Custom Domain
              </h3>
              <button onClick={() => setDomainModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <form onSubmit={handleCreateDomain} className="p-5 space-y-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Domain Name</label>
                <input
                  type="text"
                  placeholder="e.g. mycompany.com"
                  value={newDomName}
                  onChange={(e) => setNewDomName(e.target.value)}
                  required
                  className="border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
                <p className="text-[9px] text-slate-400 leading-normal mt-0.5">Do not include http:// or www. Just provide the raw domain.</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDomainModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
                >
                  Add Domain
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: EDIT QUOTA */}
      {quotaModalOpen && selectedAccount && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm border border-slate-200 overflow-hidden animate-zoom-in">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <HardDrive className="h-4 w-4 text-indigo-600" />
                Modify Mailbox Quota
              </h3>
              <button onClick={() => setQuotaModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <form onSubmit={handleSaveQuota} className="p-5 space-y-4">
              <p className="text-xs text-slate-500">Updating storage limits for: <span className="font-bold text-slate-800">{selectedAccount.email}</span></p>
              
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Storage Quota Limit</label>
                <select
                  value={editQuotaVal}
                  onChange={(e) => setEditQuotaVal(Number(e.target.value))}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white"
                >
                  <option value={250}>250 MB</option>
                  <option value={512}>512 MB</option>
                  <option value={1024}>1024 MB (1 GB)</option>
                  <option value={2048}>2048 MB (2 GB)</option>
                  <option value={-1}>Unlimited</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQuotaModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
                >
                  Save Quota
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: CHANGE PASSWORD */}
      {passwordModalOpen && selectedAccount && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm border border-slate-200 overflow-hidden animate-zoom-in">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Key className="h-4 w-4 text-indigo-600" />
                Change Password
              </h3>
              <button onClick={() => setPasswordModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <form onSubmit={handleSavePassword} className="p-5 space-y-4">
              <p className="text-xs text-slate-500">Resetting access password for: <span className="font-bold text-slate-800">{selectedAccount.email}</span></p>
              
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">New Secure Password</label>
                <input
                  type="text"
                  placeholder="Type new secure credentials..."
                  value={editPasswordVal}
                  onChange={(e) => setEditPasswordVal(e.target.value)}
                  required
                  className="border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: CONFIGURE AUTORESPONDER */}
      {arModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg border border-slate-200 overflow-hidden animate-zoom-in">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-indigo-600" />
                Setup Autoresponder (cPanel)
              </h3>
              <button onClick={() => setArModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <form onSubmit={handleSaveAr} className="p-5 space-y-4">
              <p className="text-xs text-slate-500">Configure auto-reply messages for mailbox: <span className="font-bold text-indigo-600">{arEmail}</span></p>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="ar_active_chk"
                  checked={arEnabled}
                  onChange={(e) => setArEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                />
                <label htmlFor="ar_active_chk" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Enable auto-responder trigger
                </label>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Reply Subject Line</label>
                <input
                  type="text"
                  value={arSubject}
                  onChange={(e) => setArSubject(e.target.value)}
                  required
                  className="border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Reply Body Text</label>
                <textarea
                  rows={6}
                  value={arBody}
                  onChange={(e) => setArBody(e.target.value)}
                  required
                  className="border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none font-sans"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setArModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
                >
                  Save Autoresponder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WEBMAIL COMPOSE POPUP */}
      {composeOpen && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-xl border border-slate-800 overflow-hidden animate-zoom-in">
            <div className="bg-slate-950 px-5 py-3 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-bold text-white tracking-wider uppercase flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-indigo-400" />
                New Message
              </h3>
              <button onClick={() => setComposeOpen(false)} className="text-slate-400 hover:text-white font-bold text-lg cursor-pointer">&times;</button>
            </div>

            <form onSubmit={handleSendWebmail} className="p-5 space-y-3">
              <div className="grid grid-cols-1 gap-2">
                <div className="flex items-center border-b border-slate-800 pb-1.5">
                  <span className="text-[11px] text-slate-500 w-12 uppercase font-bold">From:</span>
                  <span className="text-xs font-mono text-indigo-400 font-semibold">{webmailAccount}</span>
                </div>

                <div className="flex items-center border-b border-slate-800 pb-1.5">
                  <span className="text-[11px] text-slate-500 w-12 uppercase font-bold">To:</span>
                  <input
                    type="text"
                    value={composeTo}
                    onChange={(e) => setComposeTo(e.target.value)}
                    placeholder="Recipient address (e.g. hr@falco.com, j.jackson@globexcorp.com)"
                    required
                    className="flex-1 bg-transparent border-none text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-0 p-0"
                  />
                </div>

                <div className="flex items-center border-b border-slate-800 pb-1.5">
                  <span className="text-[11px] text-slate-500 w-12 uppercase font-bold">Subject:</span>
                  <input
                    type="text"
                    value={composeSubject}
                    onChange={(e) => setComposeSubject(e.target.value)}
                    placeholder="Mail subject..."
                    required
                    className="flex-1 bg-transparent border-none text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-0 p-0"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <textarea
                  rows={10}
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  placeholder="Write your email here..."
                  className="w-full bg-slate-950 border border-slate-800 rounded p-3 text-xs text-slate-200 font-sans focus:ring-1 focus:ring-indigo-500 focus:outline-none focus:bg-slate-950 placeholder-slate-750"
                />
              </div>

              <div className="pt-3 border-t border-slate-850 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 font-mono">Mail client: Falco Webmail Relay v1.6</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setComposeOpen(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold rounded cursor-pointer transition"
                  >
                    Discard
                  </button>
                  <button
                    type="submit"
                    disabled={sendingEmail}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-sm transition"
                  >
                    {sendingEmail ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Send Message
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default EmailHosting;
