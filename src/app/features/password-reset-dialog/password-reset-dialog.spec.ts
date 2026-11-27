import type { Mock, MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideTranslateService } from '@ngx-translate/core';
import { Subject, of, throwError } from 'rxjs';
import { PasswordResetDialog } from './password-reset-dialog';
import { PasswordResetApi } from '../../core/services/password-reset-api';

describe('PasswordResetDialog', () => {
  let fixture: ComponentFixture<PasswordResetDialog>;
  let passwordReset: MockedObject<Pick<PasswordResetApi, 'requestReset'>>;
  let close: Mock;
  let snackOpen: Mock;

  beforeEach(async () => {
    passwordReset = { requestReset: vi.fn() };
    close = vi.fn();

    await TestBed.configureTestingModule({
      imports: [PasswordResetDialog],
      providers: [
        provideTranslateService(),
        { provide: PasswordResetApi, useValue: passwordReset },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).compileComponents();

    snackOpen = vi.spyOn(MatSnackBar.prototype, 'open').mockReturnValue(undefined!);

    fixture = TestBed.createComponent(PasswordResetDialog);
    fixture.detectChanges();
  });

  function sendButton() {
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    )!;
  }

  function submit(email: string) {
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input')!;
    input.value = email;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    sendButton().click();
    fixture.detectChanges();
  }

  it('disables the send button while the request is pending', () => {
    passwordReset.requestReset.mockReturnValue(new Subject<boolean>());

    submit('alice@example.com');

    expect(passwordReset.requestReset).toHaveBeenCalledWith('alice@example.com');
    expect(sendButton().disabled).toBe(true);
    expect(close).not.toHaveBeenCalled();
  });

  it('confirms and closes once the request is done', async () => {
    passwordReset.requestReset.mockReturnValue(of(true));

    submit('alice@example.com');
    await fixture.whenStable();

    expect(snackOpen).toHaveBeenCalledWith('EMAIL_SENT', 'OK', expect.anything());
    expect(close).toHaveBeenCalled();
  });

  it('shows the same confirmation when the request fails', async () => {
    passwordReset.requestReset.mockReturnValue(throwError(() => new Error('500')));

    submit('alice@example.com');
    await fixture.whenStable();

    expect(snackOpen).toHaveBeenCalledWith('EMAIL_SENT', 'OK', expect.anything());
    expect(close).toHaveBeenCalled();
  });
});
