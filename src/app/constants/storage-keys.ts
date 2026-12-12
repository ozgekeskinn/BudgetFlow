export const STORAGE_KEYS = {
  TRANSACTIONS: 'budget-flow.transactions',
  BUDGETS: 'budget-flow.budgets',
  GOALS: 'budget-flow.goals',
  AUTH: 'budget-flow.auth',
  SETTINGS: 'budget-flow.settings',
  USERS: 'budget-flow.users',
} as const;

export function getUserFinanceKey(userId: string): string {
  return `budget-flow.user.${userId}.finance`;
}

export function getUserSettingsKey(userId: string): string {
  return `budget-flow.user.${userId}.settings`;
}
