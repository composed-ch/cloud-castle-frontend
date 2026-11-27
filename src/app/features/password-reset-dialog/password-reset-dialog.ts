import { Component, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { PasswordResetApi } from '../../core/services/password-reset-api';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-reset-password-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatSnackBarModule, TranslatePipe],
  templateUrl: './password-reset-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./password-reset-dialog.css']
})
export class PasswordResetDialog {
  dialogRef = inject(MatDialogRef<PasswordResetDialog>);
  private fb = inject(FormBuilder);
  private snack = inject(MatSnackBar);
  private passwordReset = inject(PasswordResetApi);
  private translate = inject(TranslateService);

  readonly loading = signal(false);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  async send() {
    if (this.form.invalid) return;
    this.loading.set(true);
    try {
      await firstValueFrom(this.passwordReset.requestReset(this.form.getRawValue().email));
      // TODO: Generic message (same for success/failure)?
      // TODO: translations
      this.snack.open(this.translate.instant('EMAIL_SENT'), 'OK', { duration: 5000 });
      this.dialogRef.close();
    } catch {
      this.snack.open(this.translate.instant('EMAIL_SENT'), 'OK', { duration: 5000 });
      this.dialogRef.close();
    } finally {
      this.loading.set(false);
    }
  }
}