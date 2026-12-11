import { Routes } from '@angular/router';
import { MainLayout } from './layouts/main-layout/main-layout';
import { Dashboard } from './pages/dashboard/dashboard';
import { Transactions } from './pages/transactions/transactions';
import { TransactionForm } from './pages/transaction-form/transaction-form';
import { Budgets } from './pages/budgets/budgets';
import { Goals } from './pages/goals/goals';
import { Users } from './pages/users/users';
import { Settings } from './pages/settings/settings';
import { Login } from './pages/login/login';
import { BudgetForm } from './pages/budget-form/budget-form';
import { GoalForm } from './pages/goal-form/goal-form';
import { authGuard } from './guards/auth-guard';
import { guestGuard } from './guards/guest-guard';

export const routes: Routes = [
  {
    path: 'login',
    component: Login,
    canActivate: [guestGuard],
  },
  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        component: Dashboard,
      },
      {
        path: 'transactions',
        component: Transactions,
      },
      {
        path: 'transactions/add',
        component: TransactionForm,
      },
      {
        path: 'transactions/edit/:id',
        component: TransactionForm,
      },
      {
        path: 'budgets',
        component: Budgets,
      },
      {
        path: 'budgets/add',
        component: BudgetForm,
      },
      {
        path: 'budgets/edit/:id',
        component: BudgetForm,
      },
      {
        path: 'goals',
        component: Goals,
      },
      {
        path: 'goals/add',
        component: GoalForm,
      },
      {
        path: 'goals/edit/:id',
        component: GoalForm,
      },
      {
        path: 'users',
        component: Users,
      },
      {
        path: 'settings',
        component: Settings,
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
