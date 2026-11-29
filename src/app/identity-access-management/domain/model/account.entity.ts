export type Role =
  | 'ADMIN'
  | 'ENVIRONMENTAL_ANALYST'
  | 'SUSTAINABILITY_LEAD'
  | 'OPERATIONS_MANAGER';

export interface Account {
  id: number;
  fullName: string;
  email: string;
  organizationId: number | null;
  role: Role | null;
}

export interface SignInResult {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  user: Account;
}

export const ASSIGNABLE_ROLES: Role[] = [
  'ENVIRONMENTAL_ANALYST',
  'SUSTAINABILITY_LEAD',
  'OPERATIONS_MANAGER'
];