import { Component, ChangeDetectionStrategy, DOCUMENT, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { Auth } from './core/services/auth';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { version } from '../../package.json';

const SUPPORTED_LANGUAGES = ['en', 'de'];

function savedLanguage(): string {
  const saved = localStorage.getItem('appLanguage');
  return saved && SUPPORTED_LANGUAGES.includes(saved) ? saved : 'en';
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TranslatePipe, MatToolbarModule, MatButtonModule, MatButtonToggleModule],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.css',
})
export class App {
  auth = inject(Auth);
  private router = inject(Router);
  private translate = inject(TranslateService);
  private document = inject(DOCUMENT);

  readonly version = version;
  currentYear = new Date().getFullYear();
  readonly currentLang = signal(savedLanguage());

  constructor() {
    this.translate.setFallbackLang('en');
    this.useLanguage(this.currentLang());
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  switchLanguage(lang: string) {
    this.currentLang.set(lang);
    this.useLanguage(lang);
    localStorage.setItem('appLanguage', lang);
  }

  private useLanguage(lang: string) {
    this.translate.use(lang);
    this.document.documentElement.lang = lang;
  }
}
