import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'password-reset/:token',
    loadComponent: () =>
      import('./features/password-reset/password-reset-page').then((m) => m.PasswordResetPage),
  },
  {
    path: '',
    loadComponent: () => import('./features/dashboard/dashboard-page').then((m) => m.DashboardPage),
    canActivate: [authGuard],
  },
  { path: '**', redirectTo: '' },
];
