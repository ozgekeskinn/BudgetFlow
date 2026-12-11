import { Routes } from '@angular/router';
import { MainLayout } from './layouts/main-layout/main-layout';
import { Dashboard } from './pages/dashboard/dashboard';
import { Transactions } from './pages/transactions/transactions';
import { TransactionForm } from './pages/transaction-form/transaction-form';
import { Login } from './pages/login/login';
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
        loadComponent: () => import('./pages/budgets/budgets').then((m) => m.Budgets),
      },
      {
        path: 'budgets/add',
        loadComponent: () => import('./pages/budget-form/budget-form').then((m) => m.BudgetForm),
      },
      {
        path: 'budgets/edit/:id',
        loadComponent: () => import('./pages/budget-form/budget-form').then((m) => m.BudgetForm),
      },
      {
        path: 'goals',
        loadComponent: () => import('./pages/goals/goals').then((m) => m.Goals),
      },
      {
        path: 'goals/add',
        loadComponent: () => import('./pages/goal-form/goal-form').then((m) => m.GoalForm),
      },
      {
        path: 'goals/edit/:id',
        loadComponent: () => import('./pages/goal-form/goal-form').then((m) => m.GoalForm),
      },
      {
        path: 'users',
        loadComponent: () => import('./pages/users/users').then((m) => m.Users),
      },
      {
        path: 'settings',
        loadComponent: () => import('./pages/settings/settings').then((m) => m.Settings),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
