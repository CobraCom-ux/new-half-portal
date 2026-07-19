import { PayrollRecord } from '../types';
import { isFirebaseEnabled, db } from '../firebase/config';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  getDoc 
} from 'firebase/firestore';

const COLLECTION_NAME = 'payroll';

const INITIAL_PAYROLL: PayrollRecord[] = [
  {
    id: 'pay-emp-1-2026-06',
    employeeId: 'emp-1',
    employeeName: 'Muhammad Ali',
    month: 'June 2026',
    baseSalary: 4500,
    allowances: 450, // 10% performance
    deductions: 150, // tax & health
    netSalary: 4800,
    status: 'paid',
    paymentDate: '2026-06-30',
  },
  {
    id: 'pay-emp-2-2026-06',
    employeeId: 'emp-2',
    employeeName: 'Sara Ahmed',
    month: 'June 2026',
    baseSalary: 3800,
    allowances: 200,
    deductions: 100,
    netSalary: 3900,
    status: 'paid',
    paymentDate: '2026-06-30',
  },
  {
    id: 'pay-hr-2026-06',
    employeeId: 'hr-emp-id',
    employeeName: 'Ayesha Khan',
    month: 'June 2026',
    baseSalary: 5200,
    allowances: 350,
    deductions: 200,
    netSalary: 5350,
    status: 'paid',
    paymentDate: '2026-06-30',
  },
  {
    id: 'pay-emp-1-2026-07',
    employeeId: 'emp-1',
    employeeName: 'Muhammad Ali',
    month: 'July 2026',
    baseSalary: 4500,
    allowances: 400,
    deductions: 150,
    netSalary: 4750,
    status: 'pending',
  }
];

function getLocalPayroll(): PayrollRecord[] {
  const data = localStorage.getItem(COLLECTION_NAME);
  if (!data) {
    localStorage.setItem(COLLECTION_NAME, JSON.stringify(INITIAL_PAYROLL));
    return INITIAL_PAYROLL;
  }
  return JSON.parse(data);
}

function saveLocalPayroll(payroll: PayrollRecord[]) {
  localStorage.setItem(COLLECTION_NAME, JSON.stringify(payroll));
}

export async function getAllPayroll(): Promise<PayrollRecord[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, COLLECTION_NAME);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        for (const pay of INITIAL_PAYROLL) {
          await setDoc(doc(db, COLLECTION_NAME, pay.id), pay);
        }
        return INITIAL_PAYROLL;
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PayrollRecord));
    } catch (e) {
      console.error('Firestore payroll read error, using local:', e);
      return getLocalPayroll();
    }
  } else {
    return getLocalPayroll();
  }
}

export async function getPayrollByEmployee(employeeId: string): Promise<PayrollRecord[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, COLLECTION_NAME);
      const snapshot = await getDocs(colRef);
      const all = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PayrollRecord));
      return all.filter(p => p.employeeId === employeeId);
    } catch (e) {
      const local = getLocalPayroll();
      return local.filter(p => p.employeeId === employeeId);
    }
  } else {
    const local = getLocalPayroll();
    return local.filter(p => p.employeeId === employeeId);
  }
}

export async function savePayrollRecord(record: PayrollRecord): Promise<PayrollRecord> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, COLLECTION_NAME, record.id), record);
      return record;
    } catch (e) {
      console.error('Failed to save payroll to Firestore, using local:', e);
    }
  }
  
  const local = getLocalPayroll();
  const idx = local.findIndex(p => p.id === record.id);
  if (idx > -1) {
    local[idx] = record;
  } else {
    local.push(record);
  }
  saveLocalPayroll(local);
  return record;
}
