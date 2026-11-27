import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  afterEach(() => localStorage.clear());

  function render() {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  function findButton(el: HTMLElement, text: string) {
    return Array.from(el.querySelectorAll('button')).find(b => b.textContent?.trim() === text);
  }

  it('should create the app', () => {
    expect(render().fixture.componentInstance).toBeTruthy();
  });

  it('should render the toolbar title', () => {
    expect(render().el.querySelector('mat-toolbar .title')?.textContent).toContain('Composed Cloud Castle');
  });

  describe('when logged out', () => {
    it('should show neither username nor logout button', () => {
      const { el } = render();
      expect(el.querySelector('.username')).toBeNull();
      expect(findButton(el, 'Logout')).toBeUndefined();
    });
  });

  describe('when logged in', () => {
    beforeEach(() => {
      localStorage.setItem('jwt', 'token');
      localStorage.setItem('username', 'alice');
    });

    it('should show the username and a logout button', () => {
      const { el } = render();
      expect(el.querySelector('.username')?.textContent).toContain('alice');
      expect(findButton(el, 'Logout')).toBeDefined();
    });

    it('should clear the session and navigate to /login on logout', () => {
      const { el } = render();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      findButton(el, 'Logout')!.click();

      expect(localStorage.getItem('jwt')).toBeNull();
      expect(localStorage.getItem('username')).toBeNull();
      expect(navigate).toHaveBeenCalledWith(['/login']);
    });
  });

  describe('language', () => {
    it('should default to en', () => {
      expect(render().fixture.componentInstance.currentLang).toBe('en');
    });

    it('should preselect the saved language', () => {
      localStorage.setItem('appLanguage', 'de');
      expect(render().fixture.componentInstance.currentLang).toBe('de');
    });

    it('should switch and persist the language', () => {
      const { fixture } = render();
      const translate = TestBed.inject(TranslateService);

      fixture.componentInstance.switchLanguage('de');

      expect(translate.getCurrentLang()).toBe('de');
      expect(localStorage.getItem('appLanguage')).toBe('de');
    });
  });
});
