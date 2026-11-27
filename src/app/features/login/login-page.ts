import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Auth, LoginResult } from '../../core/services/auth';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { PasswordResetDialog } from '../password-reset-dialog/password-reset-dialog';

@Component({
  selector: 'app-login-page',
  imports: [
    TranslatePipe,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatDialogModule
  ],
  templateUrl: './login-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './login-page.css'
})
export class LoginPage {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private auth = inject(Auth);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private translate = inject(TranslateService);

  loginForm: FormGroup;
  readonly showPassword = signal(false);
  constructor() {
    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required]
    });
  }

  togglePasswordVisibility() {
    this.showPassword.update(visible => !visible);
  }

  openResetDialog() {
    this.dialog.open(PasswordResetDialog, { width: '380px' });
  }

  onSubmit(): void {
    if (this.loginForm.valid) {
      const { username, password } = this.loginForm.value;
      this.auth.login(username, password).subscribe((result: LoginResult) => {
        if (result === 'success') {
          this.router.navigate(['/']);
          return;
        }
        const message = result === 'invalid-credentials' ? 'LOGIN_FAILED' : 'LOGIN_ERROR';
        this.snackBar.open(this.translate.instant(message), this.translate.instant('CLOSE'), {
          duration: 3000,
          panelClass: ['error-snackbar']
        });
      });
    }
  }
}
