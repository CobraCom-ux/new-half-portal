import { UserRole } from '../types';

export const PERMISSIONS = {
  MANAGE_EMPLOYEES: ['super_admin', 'ceo', 'hr_manager', 'admin', 'hr'] as UserRole[],
  MANAGE_PAYROLL: ['super_admin', 'ceo', 'hr_manager', 'admin', 'hr'] as UserRole[],
  MANAGE_ATTENDANCE: ['super_admin', 'ceo', 'hr_manager', 'team_lead', 'admin', 'hr'] as UserRole[],
  VIEW_ALL_STATS: ['super_admin', 'ceo', 'hr_manager', 'team_lead', 'admin', 'hr'] as UserRole[],
  MANAGE_SETTINGS: ['super_admin', 'ceo', 'admin'] as UserRole[],
  VIEW_AUDIT_LOGS: ['super_admin', 'ceo'] as UserRole[],
  VIEW_INTERVIEWS: ['super_admin', 'ceo', 'hr_manager', 'team_lead', 'admin', 'hr', 'front_desk'] as UserRole[],
  MANAGE_INTERVIEWS: ['super_admin', 'ceo', 'hr_manager', 'team_lead', 'admin', 'hr'] as UserRole[],
};

export function hasPermission(role: UserRole, action: keyof typeof PERMISSIONS): boolean {
  return PERMISSIONS[action].includes(role);
}

export function isHrOrAdmin(role: UserRole): boolean {
  return ['super_admin', 'ceo', 'hr_manager', 'admin', 'hr'].includes(role);
}

export function isEmployeeOnly(role: UserRole): boolean {
  return role === 'employee' || role === 'qa';
}

export function canViewLogs(role: UserRole): boolean {
  return role === 'super_admin' || role === 'ceo';
}
