import { Component, ChangeDetectionStrategy, DOCUMENT, inject, signal } from '@angular/core';
import { UpperCasePipe } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Auth } from './core/services/auth';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { version } from '../../package.json';

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'de', name: 'Deutsch' },
];

function savedLanguage(): string {
  const saved = localStorage.getItem('appLanguage');
  return LANGUAGES.find((l) => l.code === saved)?.code ?? 'en';
}

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    TranslatePipe,
    UpperCasePipe,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
  ],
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
  readonly languages = LANGUAGES;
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
