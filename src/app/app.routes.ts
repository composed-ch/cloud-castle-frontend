import { Routes } from '@angular/router';
import { LoginPage } from './features/login/login-page';
import { authGuard } from './core/guards/auth-guard';
import { PasswordResetPage } from './features/password-reset/password-reset-page';

export const routes: Routes = [
  { path: 'login', component: LoginPage },
  { path: 'password-reset/:token', component: PasswordResetPage },
  {
    path: '',
    loadComponent: () => import('./features/dashboard/dashboard-page')
      .then(m => m.DashboardPage),
    canActivate: [authGuard]
  },
  { path: '**', redirectTo: '' }
]