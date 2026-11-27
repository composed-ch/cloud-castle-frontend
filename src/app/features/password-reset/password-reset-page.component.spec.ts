import type { Mock, MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { PasswordResetPageComponent } from './password-reset-page.component';
import { PasswordResetService } from '../../core/services/password-reset.service';

describe('PasswordResetPageComponent', () => {
  let passwordReset: MockedObject<Pick<PasswordResetService, 'confirmReset'>>;
  let navigate: Mock;
  let snackOpen: Mock;

  beforeEach(async () => {
    passwordReset = { confirmReset: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [PasswordResetPageComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        { provide: PasswordResetService, useValue: passwordReset },
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ token: 'reset-token' })) } },
      ],
    }).compileComponents();

    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    snackOpen = vi.spyOn(MatSnackBar.prototype, 'open').mockReturnValue(undefined!);
  });

  function submitValidForm() {
    const fixture = TestBed.createComponent(PasswordResetPageComponent);
    fixture.detectChanges();
    fixture.componentInstance.resetForm.setValue({
      email: 'alice@example.com',
      password: 'abcdefgh1',
      confirm: 'abcdefgh1',
    });
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
  }

  it('goes to /login and confirms the change after a successful reset (B6)', () => {
    passwordReset.confirmReset.mockReturnValue(of(true));

    submitValidForm();

    expect(passwordReset.confirmReset).toHaveBeenCalledWith('alice@example.com', 'reset-token', 'abcdefgh1');
    expect(navigate).toHaveBeenCalledWith(['/login']);
    expect(snackOpen).toHaveBeenCalledWith('PASSWORD_CHANGED', 'OK', expect.anything());
  });

  it('stays on the page and shows an error when the reset fails', () => {
    passwordReset.confirmReset.mockReturnValue(of(false));

    submitValidForm();

    expect(navigate).not.toHaveBeenCalled();
    expect(snackOpen).toHaveBeenCalledWith('PASSWORD_RESET_FAILED', 'OK', expect.anything());
  });

  for (const [label, control] of [['Show password', 'password'], ['Show password confirmation', 'confirm']]) {
    it(`marks "${label}" as pressed only while the field is visible (B8)`, () => {
      const fixture = TestBed.createComponent(PasswordResetPageComponent);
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
