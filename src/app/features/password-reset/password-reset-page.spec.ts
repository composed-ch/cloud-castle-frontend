import type { Mock, MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { routes } from '../../app.routes';
import { PasswordResetPage } from './password-reset-page';
import { PasswordResetApi } from '../../core/services/password-reset-api';

describe('PasswordResetPage', () => {
  let passwordReset: MockedObject<Pick<PasswordResetApi, 'confirmReset'>>;
  let navigate: Mock;
  let snackOpen: Mock;

  beforeEach(async () => {
    passwordReset = { confirmReset: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [PasswordResetPage],
      providers: [
        provideTranslateService(),
        provideRouter(routes, withComponentInputBinding()),
        { provide: PasswordResetApi, useValue: passwordReset },
      ],
    }).compileComponents();

    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    snackOpen = vi.spyOn(MatSnackBar.prototype, 'open').mockReturnValue(undefined!);
  });

  async function submitValidForm() {
    const harness = await RouterTestingHarness.create();
    const page = await harness.navigateByUrl('/password-reset/reset-token', PasswordResetPage);
    page.resetForm.setValue({
      email: 'alice@example.com',
      password: 'abcdefgh1',
      confirm: 'abcdefgh1',
    });
    harness.detectChanges();
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
  }

  it('goes to /login and confirms the change after a successful reset (B6)', async () => {
    passwordReset.confirmReset.mockReturnValue(of(true));

    await submitValidForm();

    expect(passwordReset.confirmReset).toHaveBeenCalledWith(
      'alice@example.com',
      'reset-token',
      'abcdefgh1',
    );
    expect(navigate).toHaveBeenCalledWith(['/login']);
    expect(snackOpen).toHaveBeenCalledWith('PASSWORD_CHANGED', 'CLOSE', expect.anything());
  });

  it('stays on the page and shows an error when the reset fails', async () => {
    passwordReset.confirmReset.mockReturnValue(of(false));

    await submitValidForm();

    expect(navigate).not.toHaveBeenCalled();
    expect(snackOpen).toHaveBeenCalledWith('PASSWORD_RESET_FAILED', 'CLOSE', expect.anything());
  });

  it('tells the user how many different characters the password needs', () => {
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      MIN_UNIQUE_CHARACTERS: 'Use at least {{required}} different characters',
    });
    translate.use('en');
    const fixture = TestBed.createComponent(PasswordResetPage);
    fixture.detectChanges();

    const password = fixture.componentInstance.resetForm.controls.password;
    password.setValue('aaaa');
    password.markAsTouched();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('mat-error')?.textContent).toContain(
      'Use at least 8 different characters',
    );
  });

  for (const [label, control] of [
    ['SHOW_PASSWORD', 'password'],
    ['SHOW_PASSWORD_CONFIRMATION', 'confirm'],
  ]) {
    it(`marks "${label}" as pressed only while the field is visible (B8)`, () => {
      const fixture = TestBed.createComponent(PasswordResetPage);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;
      const toggle = el.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
      const input = el.querySelector<HTMLInputElement>(`input[formControlName="${control}"]`)!;

      expect(toggle.getAttribute('aria-pressed')).toBe('false');
      expect(input.type).toBe('password');

      toggle.click();
      fixture.detectChanges();

      expect(toggle.getAttribute('aria-pressed')).toBe('true');
      expect(input.type).toBe('text');
    });
  }
});
