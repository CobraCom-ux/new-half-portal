import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where 
} from 'firebase/firestore';
import { db, isFirebaseEnabled } from './config';

export { collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where };

export async function getCollectionData(collectionName: string) {
  if (!isFirebaseEnabled || !db) {
    throw new Error('Firestore is disabled or not configured');
  }
  const colRef = collection(db, collectionName);
  const snapshot = await getDocs(colRef);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function setDocument(collectionName: string, docId: string, data: any) {
  if (!isFirebaseEnabled || !db) {
    throw new Error('Firestore is disabled or not configured');
  }
  const docRef = doc(db, collectionName, docId);
  return setDoc(docRef, data, { merge: true });
}

export async function deleteDocument(collectionName: string, docId: string) {
  if (!isFirebaseEnabled || !db) {
    throw new Error('Firestore is disabled or not configured');
  }
  const docRef = doc(db, collectionName, docId);
  return deleteDoc(docRef);
}
