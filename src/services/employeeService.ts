import { Employee } from '../types';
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

const COLLECTION_NAME = 'employees';

const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'superadmin-emp-id',
    firstName: 'Zulqarnain',
    lastName: 'Akram',
    email: 'admin@falco.com',
    phone: '+92 300 1234567',
    department: 'Administration',
    designation: 'CEO & Super Admin',
    role: 'super_admin',
    joiningDate: '2025-01-15',
    salary: 8500,
    status: 'active',
    employeeIdCode: 'FC-001',
  },
  {
    id: 'ceo-emp-id',
    firstName: 'Zulqarnain',
    lastName: 'CEO',
    email: 'ceo@falco.com',
    phone: '+92 300 1234568',
    department: 'Executive',
    designation: 'Chief Executive Officer',
    role: 'ceo',
    joiningDate: '2025-01-15',
    salary: 9500,
    status: 'active',
    employeeIdCode: 'FC-001A',
  },
  {
    id: 'hr-emp-id',
    firstName: 'Ayesha',
    lastName: 'Khan',
    email: 'hr@falco.com',
    phone: '+92 321 7654321',
    department: 'Human Resources',
    designation: 'HR Manager',
    role: 'hr_manager',
    joiningDate: '2025-03-01',
    salary: 5200,
    status: 'active',
    employeeIdCode: 'FC-002',
  },
  {
    id: 'emp-1',
    firstName: 'Muhammad',
    lastName: 'Ali',
    email: 'ali@falco.com',
    phone: '+92 333 4567890',
    department: 'Engineering',
    designation: 'Engineering Team Lead',
    role: 'team_lead',
    joiningDate: '2025-06-10',
    salary: 6500,
    status: 'active',
    employeeIdCode: 'FC-003',
  },
  {
    id: 'emp-2',
    firstName: 'Sara',
    lastName: 'Ahmed',
    email: 'sara@falco.com',
    phone: '+92 315 9876543',
    department: 'Product Design',
    designation: 'UI/UX Designer',
    role: 'employee',
    joiningDate: '2025-08-18',
    salary: 3800,
    status: 'active',
    employeeIdCode: 'FC-004',
  },
  {
    id: 'emp-3',
    firstName: 'Bilal',
    lastName: 'Hassan',
    email: 'qa@falco.com',
    phone: '+92 304 5554433',
    department: 'Quality Assurance',
    designation: 'Lead QA Engineer',
    role: 'qa',
    joiningDate: '2025-09-01',
    salary: 4000,
    status: 'active',
    employeeIdCode: 'FC-005',
  },
  {
    id: 'frontdesk-emp-id',
    firstName: 'Zainab',
    lastName: 'Fatima',
    email: 'frontdesk@falco.com',
    phone: '+92 345 1122334',
    department: 'Administration',
    designation: 'Front Desk Officer',
    role: 'front_desk',
    joiningDate: '2025-10-01',
    salary: 2500,
    status: 'active',
    employeeIdCode: 'FC-006',
  }
];

function getLocalEmployees(): Employee[] {
  const data = localStorage.getItem(COLLECTION_NAME);
  if (!data) {
    localStorage.setItem(COLLECTION_NAME, JSON.stringify(INITIAL_EMPLOYEES));
    return INITIAL_EMPLOYEES;
  }
  
  // Self-healing check: if the local storage doesn't contain the new front_desk role, force-refresh it
  try {
    const parsed: Employee[] = JSON.parse(data);
    const hasFrontDesk = parsed.some(emp => emp.role === 'front_desk');
    if (!hasFrontDesk) {
      localStorage.setItem(COLLECTION_NAME, JSON.stringify(INITIAL_EMPLOYEES));
      return INITIAL_EMPLOYEES;
    }
    return parsed;
  } catch (e) {
    localStorage.setItem(COLLECTION_NAME, JSON.stringify(INITIAL_EMPLOYEES));
    return INITIAL_EMPLOYEES;
  }
}

function saveLocalEmployees(employees: Employee[]) {
  localStorage.setItem(COLLECTION_NAME, JSON.stringify(employees));
}

export async function getAllEmployees(): Promise<Employee[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, COLLECTION_NAME);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        // Seed Firestore if empty
        for (const emp of INITIAL_EMPLOYEES) {
          await setDoc(doc(db, COLLECTION_NAME, emp.id), emp);
        }
        return INITIAL_EMPLOYEES;
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Employee));
    } catch (e) {
      console.error('Failed to get employees from Firestore, falling back to local storage:', e);
      return getLocalEmployees();
    }
  } else {
    return getLocalEmployees();
  }
}

export async function getEmployeeById(id: string): Promise<Employee | null> {
  if (isFirebaseEnabled && db) {
    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as Employee;
      }
      return null;
    } catch (e) {
      const local = getLocalEmployees();
      return local.find(emp => emp.id === id) || null;
    }
  } else {
    const local = getLocalEmployees();
    return local.find(emp => emp.id === id) || null;
  }
}

export async function saveEmployee(employee: Employee): Promise<Employee> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, COLLECTION_NAME, employee.id), employee);
      return employee;
    } catch (e) {
      console.error('Failed to save to Firestore, using local:', e);
    }
  }
  
  const local = getLocalEmployees();
  const idx = local.findIndex(emp => emp.id === employee.id);
  if (idx > -1) {
    local[idx] = employee;
  } else {
    local.push(employee);
  }
  saveLocalEmployees(local);
  return employee;
}

export async function deleteEmployee(id: string): Promise<void> {
  if (isFirebaseEnabled && db) {
    try {
      await deleteDoc(doc(db, COLLECTION_NAME, id));
      return;
    } catch (e) {
      console.error('Failed to delete from Firestore, using local:', e);
    }
  }
  
  const local = getLocalEmployees();
  const filtered = local.filter(emp => emp.id !== id);
  saveLocalEmployees(filtered);
}
