export interface Goal {
  id: number;
  name: string;
  targetAmount: number;
  savedAmount: number;
}

export type GoalInput = Omit<Goal, 'id' | 'savedAmount'>;

export interface GoalSummary extends Goal {
  remaining: number;
  percentage: number;
  isCompleted: boolean;
}
