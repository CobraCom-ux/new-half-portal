import { AttendanceRecord } from '../types';
import { isFirebaseEnabled, db } from '../firebase/config';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  query, 
  where 
} from 'firebase/firestore';

const COLLECTION_NAME = 'attendance';

// Generate some initial mock attendance records for the last few days
function generateMockAttendance(): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];
  const employees = ['admin-emp-id', 'hr-emp-id', 'emp-1', 'emp-2'];
  const names = ['Zulqarnain Akram', 'Ayesha Khan', 'Muhammad Ali', 'Sara Ahmed'];
  
  // Create history for past 5 working days
  const today = new Date();
  let dayCounter = 0;
  
  for (let i = 0; i < 10; i++) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    // skip weekends
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    
    const dateStr = d.toISOString().split('T')[0];
    dayCounter++;
    
    employees.forEach((empId, index) => {
      // Admin might skip checking in occasionally, others checked in
      if (empId === 'admin-emp-id' && dayCounter % 3 === 0) return;
      
      const isLate = index === 2 && dayCounter % 4 === 0; // Muhammad Ali occasionally late
      const checkInTime = isLate ? '09:45 AM' : '08:50 AM';
      const checkOutTime = '05:30 PM';
      
      records.push({
        id: `att-${empId}-${dateStr}`,
        employeeId: empId,
        employeeName: names[index],
        date: dateStr,
        checkIn: checkInTime,
        checkOut: checkOutTime,
        status: isLate ? 'late' : 'present',
        notes: isLate ? 'Faced traffic' : 'Regular day',
      });
    });
  }
  return records;
}

const INITIAL_ATTENDANCE = generateMockAttendance();

function getLocalAttendance(): AttendanceRecord[] {
  const data = localStorage.getItem(COLLECTION_NAME);
  if (!data) {
    localStorage.setItem(COLLECTION_NAME, JSON.stringify(INITIAL_ATTENDANCE));
    return INITIAL_ATTENDANCE;
  }
  return JSON.parse(data);
}

function saveLocalAttendance(records: AttendanceRecord[]) {
  localStorage.setItem(COLLECTION_NAME, JSON.stringify(records));
}

export async function getAllAttendance(): Promise<AttendanceRecord[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, COLLECTION_NAME);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        // Seed
        for (const rec of INITIAL_ATTENDANCE) {
          await setDoc(doc(db, COLLECTION_NAME, rec.id), rec);
        }
        return INITIAL_ATTENDANCE;
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AttendanceRecord));
    } catch (e) {
      console.error('Firestore attendance error, using local:', e);
      return getLocalAttendance();
    }
  } else {
    return getLocalAttendance();
  }
}

export async function getAttendanceByEmployee(employeeId: string): Promise<AttendanceRecord[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, COLLECTION_NAME);
      const q = query(colRef, where('employeeId', '==', employeeId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AttendanceRecord));
    } catch (e) {
      const local = getLocalAttendance();
      return local.filter(rec => rec.employeeId === employeeId);
    }
  } else {
    const local = getLocalAttendance();
    return local.filter(rec => rec.employeeId === employeeId);
  }
}

export async function checkIn(employeeId: string, employeeName: string, notes?: string): Promise<AttendanceRecord> {
  const todayStr = new Date().toISOString().split('T')[0];
  const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  
  // Calculate status based on standard start or configured settings
  let startHour = 9;
  let startMinute = 0;
  try {
    const cached = localStorage.getItem('falco_org_settings');
    if (cached) {
      const parsed = JSON.parse(cached);
      // parsed.workingHoursStart is in format "09:00 AM" or similar
      const timeParts = parsed.workingHoursStart.match(/^(\d+):(\d+)\s*(AM|PM)$/i);
      if (timeParts) {
        let hr = parseInt(timeParts[1], 10);
        const min = parseInt(timeParts[2], 10);
        const ampm = timeParts[3].toUpperCase();
        if (ampm === 'PM' && hr < 12) hr += 12;
        if (ampm === 'AM' && hr === 12) hr = 0;
        startHour = hr;
        startMinute = min;
      }
    }
  } catch (e) {
    // ignore
  }

  const now = new Date();
  const limit = new Date();
  limit.setHours(startHour, startMinute + 15, 0); // 15-minute grace limit
  const status = now > limit ? 'late' : 'present';

  const newRecord: AttendanceRecord = {
    id: `att-${employeeId}-${todayStr}`,
    employeeId,
    employeeName,
    date: todayStr,
    checkIn: timeStr,
    status,
    notes: notes || (status === 'late' ? 'Late check-in' : 'On-time check-in'),
  };

  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, COLLECTION_NAME, newRecord.id), newRecord);
      return newRecord;
    } catch (e) {
      console.error('Failed Firestore checkIn, using local:', e);
    }
  }

  const local = getLocalAttendance();
  // Ensure we don't duplicate logs for the same day
  const existingIdx = local.findIndex(rec => rec.employeeId === employeeId && rec.date === todayStr);
  if (existingIdx > -1) {
    local[existingIdx] = newRecord;
  } else {
    local.push(newRecord);
  }
  saveLocalAttendance(local);
  return newRecord;
}

export async function checkOut(employeeId: string): Promise<AttendanceRecord | null> {
  const todayStr = new Date().toISOString().split('T')[0];
  const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

  if (isFirebaseEnabled && db) {
    try {
      const docRef = doc(db, COLLECTION_NAME, `att-${employeeId}-${todayStr}`);
      const snapshot = await getDocs(collection(db, COLLECTION_NAME)); // simple check
      const recordDoc = snapshot.docs.find(d => d.id === `att-${employeeId}-${todayStr}`);
      if (recordDoc) {
        const data = recordDoc.data() as AttendanceRecord;
        const updated = { ...data, checkOut: timeStr };
        await setDoc(doc(db, COLLECTION_NAME, updated.id), updated);
        return updated;
      }
    } catch (e) {
      console.error('Failed Firestore checkOut, using local:', e);
    }
  }

  const local = getLocalAttendance();
  const recordIdx = local.findIndex(rec => rec.employeeId === employeeId && rec.date === todayStr);
  if (recordIdx > -1) {
    local[recordIdx].checkOut = timeStr;
    saveLocalAttendance(local);
    return local[recordIdx];
  }
  return null;
}

export async function saveAttendanceRecordDirectly(record: AttendanceRecord): Promise<AttendanceRecord> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, COLLECTION_NAME, record.id), record);
      return record;
    } catch (e) {
      console.error('Failed to save to Firestore directly:', e);
    }
  }
  
  const local = getLocalAttendance();
  const idx = local.findIndex(r => r.id === record.id);
  if (idx > -1) {
    local[idx] = record;
  } else {
    local.push(record);
  }
  saveLocalAttendance(local);
  return record;
}
