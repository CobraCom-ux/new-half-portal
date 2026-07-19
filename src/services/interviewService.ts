import { CandidateInterview } from '../types';
import { isFirebaseEnabled, db } from '../firebase/config';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  deleteDoc 
} from 'firebase/firestore';

const COLLECTION_NAME = 'interviews';

const INITIAL_CANDIDATES: CandidateInterview[] = [
  {
    id: 'cand-1',
    name: 'Usman Ghani',
    fatherName: 'Ghani-ur-Rehman',
    contactNumber: '+92 300 9876541',
    experience: '2 Years',
    education: 'BS Computer Science',
    address: 'Johar Town, Lahore',
    expectedSalary: 850,
    submittedBy: 'frontdesk-emp-id',
    submittedByName: 'Zainab Fatima',
    createdAt: '2026-07-13T10:30:00.000Z',
    status: 'pending'
  },
  {
    id: 'cand-2',
    name: 'Maria Yousaf',
    fatherName: 'Yousaf Ali',
    contactNumber: '+92 321 4455661',
    experience: 'Fresh Graduate',
    education: 'BBA - Marketing',
    address: 'Gulberg III, Lahore',
    expectedSalary: 550,
    submittedBy: 'frontdesk-emp-id',
    submittedByName: 'Zainab Fatima',
    createdAt: '2026-07-14T08:15:00.000Z',
    status: 'pending',
    assignedToId: 'hr-emp-id',
    assignedToName: 'Ayesha Khan'
  },
  {
    id: 'cand-3',
    name: 'Kamran Shah',
    fatherName: 'Zia-ul-Haq Shah',
    contactNumber: '+92 333 1122331',
    experience: '5 Years',
    education: 'MS Software Engineering',
    address: 'DHA Phase 5, Lahore',
    expectedSalary: 2200,
    submittedBy: 'frontdesk-emp-id',
    submittedByName: 'Zainab Fatima',
    createdAt: '2026-07-12T14:00:00.000Z',
    status: 'hired',
    assignedToId: 'ceo-emp-id',
    assignedToName: 'Zulqarnain CEO',
    offerSalary: 2100,
    joiningDate: '2026-08-01',
    designation: 'Senior Engineer',
    notes: 'Outstanding technical assessment and architecture grasp.'
  }
];

function getLocalCandidates(): CandidateInterview[] {
  const data = localStorage.getItem(COLLECTION_NAME);
  if (!data) {
    localStorage.setItem(COLLECTION_NAME, JSON.stringify(INITIAL_CANDIDATES));
    return INITIAL_CANDIDATES;
  }
  return JSON.parse(data);
}

function saveLocalCandidates(candidates: CandidateInterview[]) {
  localStorage.setItem(COLLECTION_NAME, JSON.stringify(candidates));
}

export async function getAllInterviews(): Promise<CandidateInterview[]> {
  if (isFirebaseEnabled && db) {
    try {
      const colRef = collection(db, COLLECTION_NAME);
      const snapshot = await getDocs(colRef);
      if (snapshot.empty) {
        // Seed
        for (const cand of INITIAL_CANDIDATES) {
          await setDoc(doc(db, COLLECTION_NAME, cand.id), cand);
        }
        return INITIAL_CANDIDATES;
      }
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CandidateInterview));
    } catch (e) {
      console.error('Firestore interview error, using local:', e);
      return getLocalCandidates();
    }
  } else {
    return getLocalCandidates();
  }
}

export async function saveInterview(interview: CandidateInterview): Promise<CandidateInterview> {
  if (isFirebaseEnabled && db) {
    try {
      await setDoc(doc(db, COLLECTION_NAME, interview.id), interview);
      return interview;
    } catch (e) {
      console.error('Failed to save candidate to Firestore, using local:', e);
    }
  }

  const local = getLocalCandidates();
  const idx = local.findIndex(cand => cand.id === interview.id);
  if (idx > -1) {
    local[idx] = interview;
  } else {
    local.push(interview);
  }
  saveLocalCandidates(local);
  return interview;
}

export async function deleteInterview(id: string): Promise<void> {
  if (isFirebaseEnabled && db) {
    try {
      await deleteDoc(doc(db, COLLECTION_NAME, id));
      return;
    } catch (e) {
      console.error('Failed to delete candidate from Firestore, using local:', e);
    }
  }

  const local = getLocalCandidates();
  const filtered = local.filter(cand => cand.id !== id);
  saveLocalCandidates(filtered);
}
