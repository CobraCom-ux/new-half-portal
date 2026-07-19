import { 
  signInWithEmailAndPassword, 
  signOut as fbSignOut, 
  createUserWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { auth, isFirebaseEnabled } from './config';

export async function loginWithFirebase(email: string, password: string) {
  if (!isFirebaseEnabled || !auth) {
    throw new Error('Firebase Auth is disabled or not configured');
  }
  return signInWithEmailAndPassword(auth, email, password);
}

export async function registerWithFirebase(email: string, password: string, displayName: string) {
  if (!isFirebaseEnabled || !auth) {
    throw new Error('Firebase Auth is disabled or not configured');
  }
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  if (userCredential.user) {
    await updateProfile(userCredential.user, { displayName });
  }
  return userCredential;
}

export async function logoutWithFirebase() {
  if (!isFirebaseEnabled || !auth) {
    return;
  }
  return fbSignOut(auth);
}
