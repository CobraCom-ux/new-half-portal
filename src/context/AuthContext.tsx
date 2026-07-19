import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '../types';
import { auth, isFirebaseEnabled } from '../firebase/config';
import { loginWithFirebase, logoutWithFirebase } from '../firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { getEmployeeById, getAllEmployees, saveEmployee } from '../services/employeeService';

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserRole: (newRole: UserRole) => void;
  updateUserProfile: (displayName: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper to look up employee role by email
async function findUserRoleAndIdByEmail(email: string): Promise<{ role: UserRole; employeeId?: string; displayName: string }> {
  const employees = await getAllEmployees();
  const matched = employees.find(emp => emp.email.toLowerCase() === email.toLowerCase());
  
  if (matched) {
    return { 
      role: matched.role, 
      employeeId: matched.id, 
      displayName: `${matched.firstName} ${matched.lastName}` 
    };
  }
  
  // Default values based on email suffix / keywords
  const lowerEmail = email.toLowerCase();
  if (lowerEmail.includes('superadmin')) {
    return { role: 'super_admin', displayName: 'Super Admin' };
  } else if (lowerEmail.includes('ceo')) {
    return { role: 'ceo', displayName: 'Chief Executive Officer' };
  } else if (lowerEmail.includes('hrmanager') || lowerEmail.includes('hr')) {
    return { role: 'hr_manager', displayName: 'HR Manager' };
  } else if (lowerEmail.includes('teamlead') || lowerEmail.includes('lead')) {
    return { role: 'team_lead', displayName: 'Team Lead' };
  } else if (lowerEmail.includes('qa')) {
    return { role: 'qa', displayName: 'Quality Assurance Specialist' };
  } else if (lowerEmail.includes('frontdesk') || lowerEmail.includes('reception') || lowerEmail.includes('desk')) {
    return { role: 'front_desk', displayName: 'Front Desk Officer' };
  } else if (lowerEmail.includes('admin')) {
    return { role: 'super_admin', displayName: 'Admin User' };
  }
  return { role: 'employee', displayName: 'Staff Member' };
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // If Firebase Auth is enabled, listen to live auth changes
    if (isFirebaseEnabled && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          try {
            const { role, employeeId, displayName } = await findUserRoleAndIdByEmail(fbUser.email || '');
            setUser({
              uid: fbUser.uid,
              email: fbUser.email || '',
              displayName: fbUser.displayName || displayName,
              role: role,
              employeeId: employeeId,
              photoURL: fbUser.photoURL || undefined
            });
          } catch (e) {
            console.error('Error fetching employee details for authed user', e);
            setUser({
              uid: fbUser.uid,
              email: fbUser.email || '',
              displayName: fbUser.displayName || 'User',
              role: 'employee',
            });
          }
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return () => unsubscribe();
    } else {
      // Offline LocalStorage Auth simulation
      const cached = localStorage.getItem('falco_auth_session');
      if (cached) {
        setUser(JSON.parse(cached));
      }
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      if (isFirebaseEnabled && auth) {
        // Real Login
        await loginWithFirebase(email, password);
      } else {
        // Mock Login for preview
        const { role, employeeId, displayName } = await findUserRoleAndIdByEmail(email);
        const mockUser: User = {
          uid: employeeId || `mock-uid-${Date.now()}`,
          email,
          displayName,
          role,
          employeeId: employeeId,
        };
        localStorage.setItem('falco_auth_session', JSON.stringify(mockUser));
        setUser(mockUser);
      }
    } catch (error) {
      setLoading(false);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      if (isFirebaseEnabled && auth) {
        await logoutWithFirebase();
      } else {
        localStorage.removeItem('falco_auth_session');
        setUser(null);
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      setLoading(false);
    }
  };

  const updateUserRole = (newRole: UserRole) => {
    if (user) {
      const updated = { ...user, role: newRole };
      setUser(updated);
      if (!isFirebaseEnabled) {
        localStorage.setItem('falco_auth_session', JSON.stringify(updated));
      }
    }
  };

  const updateUserProfile = async (displayName: string) => {
    if (user) {
      const updated = { ...user, displayName };
      setUser(updated);
      if (!isFirebaseEnabled) {
        localStorage.setItem('falco_auth_session', JSON.stringify(updated));
      }
      
      // Update matched employee if exists
      if (user.employeeId) {
        try {
          const emp = await getEmployeeById(user.employeeId);
          if (emp) {
            const parts = displayName.trim().split(/\s+/);
            const firstName = parts[0] || '';
            const lastName = parts.slice(1).join(' ') || '';
            const updatedEmp = { ...emp, firstName, lastName };
            await saveEmployee(updatedEmp);
          }
        } catch (e) {
          console.error('Error updating matched employee on profile update:', e);
        }
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUserRole, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
