import { Component, ChangeDetectionStrategy, inject, input, signal } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { PasswordResetApi } from '../../core/services/password-reset-api';
import { minUniqueChars, matchFields } from '../../shared/validators/password-validators';

@Component({
  selector: 'app-password-reset-page',
  imports: [
    TranslatePipe,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule
  ],
  templateUrl: './password-reset-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './password-reset-page.css'
})
export class PasswordResetPage {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private snackBar = inject(MatSnackBar);
  private passwordReset = inject(PasswordResetApi);
  private translate = inject(TranslateService);

  readonly resetForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, minUniqueChars(8)]],
    confirm: ['', [Validators.required]],
  },
  {
    validators: [matchFields('password', 'confirm')]
  });
  readonly showPassword = signal(false);
  readonly showConfirm = signal(false);
  readonly token = input.required<string>();

  togglePasswordVisibility() {
    this.showPassword.update(visible => !visible);
  }

  toggleConfirmVisibility() {
    this.showConfirm.update(visible => !visible);
  }

  onSubmit(): void {
    if (!this.resetForm.valid) return;

    const { email, password } = this.resetForm.getRawValue();
    this.passwordReset.confirmReset(email, this.token(), password).subscribe(success => {
      if (success) {
        this.router.navigate(['/login']);
        this.snackBar.open(this.translate.instant('PASSWORD_CHANGED'), 'OK', {
          duration: 3000
        });
      } else {
        this.snackBar.open(this.translate.instant('PASSWORD_RESET_FAILED'), 'OK', {
          duration: 3000,
          panelClass: ['error-snackbar']
        });
      }
    });
  }

  navigateToLogin() {
    this.router.navigateByUrl("/login");
  }
}
