import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { App } from './app';
import { Auth } from './core/services/auth';
import { version } from '../../package.json';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideTranslateService(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'en';
  });

  function render() {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  function findButton(el: HTMLElement, text: string) {
    return Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);
  }

  it('should create the app', () => {
    expect(render().fixture.componentInstance).toBeTruthy();
  });

  it('should render the toolbar title', () => {
    expect(render().el.querySelector('mat-toolbar .title')?.textContent).toContain(
      'Composed Cloud Castle',
    );
  });

  it('shows the version from package.json in the toolbar', () => {
    expect(render().el.querySelector('mat-toolbar .title')?.textContent?.trim()).toBe(
      `Composed Cloud Castle ${version}`,
    );
  });

  describe('when logged out', () => {
    it('should show neither username nor logout button', () => {
      const { el } = render();
      expect(el.querySelector('.username')).toBeNull();
      expect(findButton(el, 'LOGOUT')).toBeUndefined();
    });

    it('shows the username once the user logs in', () => {
      const { fixture, el } = render();

      TestBed.inject(Auth).login('alice', 'secret').subscribe();
      TestBed.inject(HttpTestingController)
        .expectOne(() => true)
        .flush({ token: 'token' });
      fixture.detectChanges();

      expect(el.querySelector('.username')?.textContent).toContain('alice');
      expect(findButton(el, 'LOGOUT')).toBeDefined();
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
      expect(findButton(el, 'LOGOUT')).toBeDefined();
    });

    it('should clear the session and navigate to /login on logout', () => {
      const { el } = render();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      findButton(el, 'LOGOUT')!.click();

      expect(localStorage.getItem('jwt')).toBeNull();
      expect(localStorage.getItem('username')).toBeNull();
      expect(navigate).toHaveBeenCalledWith(['/login']);
    });

    it('hides the username and logout button when the session ends elsewhere', () => {
      const { fixture, el } = render();

      TestBed.inject(Auth).logout();
      fixture.detectChanges();

      expect(el.querySelector('.username')).toBeNull();
      expect(findButton(el, 'LOGOUT')).toBeUndefined();
    });
  });

  describe('language', () => {
    it('should default to en', () => {
      expect(render().fixture.componentInstance.currentLang()).toBe('en');
    });

    it('should preselect the saved language', () => {
      localStorage.setItem('appLanguage', 'de');
      expect(render().fixture.componentInstance.currentLang()).toBe('de');
    });

    it('translates into the saved language from the start', () => {
      localStorage.setItem('appLanguage', 'de');
      render();

      expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('de');
    });

    it('keeps en as the fallback for missing translations', () => {
      localStorage.setItem('appLanguage', 'de');
      render();

      expect(TestBed.inject(TranslateService).getFallbackLang()).toBe('en');
    });

    it('sets the page language to the saved language at startup', () => {
      localStorage.setItem('appLanguage', 'de');
      render();

      expect(document.documentElement.lang).toBe('de');
    });

    it('updates the page language when the user switches', () => {
      const { fixture } = render();

      fixture.componentInstance.switchLanguage('de');

      expect(document.documentElement.lang).toBe('de');
    });

    it('ignores an unsupported saved language', () => {
      localStorage.setItem('appLanguage', 'fr');
      const { fixture } = render();

      expect(fixture.componentInstance.currentLang()).toBe('en');
      expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('en');
    });

    function languageButton(el: HTMLElement) {
      return el.querySelector<HTMLButtonElement>('button[aria-label="LANGUAGE"]')!;
    }

    function openLanguageMenu(fixture: ReturnType<typeof render>['fixture']) {
      languageButton(fixture.nativeElement).click();
      fixture.detectChanges();
      return Array.from(document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'));
    }

    it('shows the current language on the language button', () => {
      const { fixture, el } = render();
      expect(languageButton(el).textContent).toContain('EN');

      fixture.componentInstance.switchLanguage('de');
      fixture.detectChanges();

      expect(languageButton(el).textContent).toContain('DE');
    });

    it('lists the languages in their own names and marks the current one', () => {
      localStorage.setItem('appLanguage', 'de');
      const items = openLanguageMenu(render().fixture);

      expect(items.map((i) => [i.textContent?.trim(), i.lang, i.ariaChecked])).toEqual([
        ['English', 'en', 'false'],
        ['check Deutsch', 'de', 'true'],
      ]);
    });

    it('switches the language from the menu', () => {
      const { fixture, el } = render();

      openLanguageMenu(fixture)
        .find((i) => i.lang === 'de')!
        .click();
      fixture.detectChanges();

      expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('de');
      expect(localStorage.getItem('appLanguage')).toBe('de');
      expect(languageButton(el).textContent).toContain('DE');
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
