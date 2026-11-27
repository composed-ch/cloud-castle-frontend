import type { Mock, MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { LoginPageComponent } from './login-page.component';
import { AuthService, LoginResult } from '../../core/services/auth.service';

describe('LoginPageComponent', () => {
  let auth: MockedObject<Pick<AuthService, 'login'>>;
  let navigate: Mock;
  let snackOpen: Mock;

  beforeEach(async () => {
    auth = { login: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [provideTranslateService(), provideRouter([]), { provide: AuthService, useValue: auth }],
    }).compileComponents();

    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    // The component gets its own MatSnackBar instance via MatSnackBarModule, so spy on the class.
    snackOpen = vi.spyOn(MatSnackBar.prototype, 'open').mockReturnValue(undefined!);
  });

  function submit(result: LoginResult) {
    auth.login.mockReturnValue(of(result));
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.detectChanges();
    fixture.componentInstance.loginForm.setValue({ username: 'alice', password: 'secret' });
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
  }

  it('goes to the dashboard after a successful login', () => {
    submit('success');

    expect(navigate).toHaveBeenCalledWith(['/']);
    expect(snackOpen).not.toHaveBeenCalled();
  });

  it('tells the user the credentials are wrong on invalid credentials (B7)', () => {
    submit('invalid-credentials');

    expect(navigate).not.toHaveBeenCalled();
    expect(snackOpen).toHaveBeenCalledWith('LOGIN_FAILED', 'CLOSE', expect.anything());
  });

  it('tells the user the login is unavailable on a server error (B7)', () => {
    submit('error');

    expect(navigate).not.toHaveBeenCalled();
    expect(snackOpen).toHaveBeenCalledWith('LOGIN_ERROR', 'CLOSE', expect.anything());
  });

  it('marks the show-password button as pressed only while the password is visible (B8)', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const toggle = el.querySelector<HTMLButtonElement>('button[aria-label="Show password"]')!;
    const input = el.querySelector<HTMLInputElement>('input[formControlName="password"]')!;

    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(input.type).toBe('password');

    toggle.click();
    fixture.detectChanges();

    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(input.type).toBe('text');
  });
});
