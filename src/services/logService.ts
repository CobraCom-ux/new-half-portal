import { isFirebaseEnabled, db } from '../firebase/config';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc,
} from 'firebase/firestore';

export interface AuditLog {
  id: string;
  timestamp: string; // ISO string
  actorId: string;
  actorName: string;
  actorRole: string;
  actionType: string; // 'CREATE_EMPLOYEE' | 'UPDATE_EMPLOYEE' | 'ACTIVATE_ACCOUNT' | 'DEACTIVATE_ACCOUNT' | 'MANUAL_ATTENDANCE' | etc.
  targetId: string;
  targetName: string;
  details: string;
}

const COLLECTION_NAME = 'audit_logs';

const INITIAL_LOGS: AuditLog[] = [
  {
    id: 'initial-log-1',
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(), // 1 day ago
    actorId: 'admin-emp-id',
    actorName: 'Zulqarnain Akram',
    actorRole: 'ceo',
    actionType: 'CREATE_EMPLOYEE',
    targetId: 'emp-3',
    targetName: 'Bilal Hassan',
    details: 'Initial system setup: Registered employee Bilal Hassan.',
  },
  {
    id: 'initial-log-2',
    timestamp: new Date(Date.now() - 3600000 * 5).toISOString(), // 5 hours ago
    actorId: 'hr-emp-id',
    actorName: 'Ayesha Khan',
    actorRole: 'hr_manager',
    actionType: 'UPDATE_EMPLOYEE',
    targetId: 'emp-2',
    targetName: 'Sara Ahmed',
    details: 'Updated contact phone number for Sara Ahmed.',
  }
];

function getLocalLogs(): AuditLog[] {
  const data = localStorage.getItem(COLLECTION_NAME);
  if (!data) {
    localStorage.setItem(COLLECTION_NAME, JSON.stringify(INITIAL_LOGS));
    return INITIAL_LOGS;
  }
  return JSON.parse(data);
}

function saveLocalLogs(logs: AuditLog[]) {
  localStorage.setItem(COLLECTION_NAME, JSON.stringify(logs));
}

export async function getAuditLogs(): Promise<AuditLog[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, COLLECTION_NAME);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        for (const log of INITIAL_LOGS) {
          await setDoc(doc(db, COLLECTION_NAME, log.id), log);
        }
        return INITIAL_LOGS;
      }
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AuditLog));
      return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    } catch (e) {
      console.error('Failed to get logs from Firestore, falling back to local storage:', e);
      return getLocalLogs().sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }
  } else {
    return getLocalLogs().sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }
}

export async function addAuditLog(
  actor: { uid: string; displayName: string; role: string },
  actionType: string,
  targetId: string,
  targetName: string,
  details: string
): Promise<AuditLog> {
  const newLog: AuditLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    timestamp: new Date().toISOString(),
    actorId: actor.uid,
    actorName: actor.displayName,
    actorRole: actor.role,
    actionType,
    targetId,
    targetName,
    details,
  };

  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, COLLECTION_NAME, newLog.id), newLog);
      return newLog;
    } catch (e) {
      console.error('Failed to add audit log to Firestore, saving to local storage:', e);
    }
  }

  const logs = getLocalLogs();
  logs.push(newLog);
  saveLocalLogs(logs);
  return newLog;
}
