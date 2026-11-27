import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { Auth } from './core/services/auth';
import { TranslateService } from '@ngx-translate/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatDividerModule,
    MatButtonToggleModule
  ],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.css'
})
export class App {
  auth = inject(Auth);
  private router = inject(Router);
  private translate = inject(TranslateService);

  title = 'Composed Cloud Castle';
  currentYear = new Date().getFullYear();
  readonly currentLang = signal(localStorage.getItem('appLanguage') || 'en');

  constructor() {
    this.translate.setFallbackLang(this.currentLang());
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  switchLanguage(lang: string) {
    this.currentLang.set(lang);
    this.translate.use(lang);
    localStorage.setItem('appLanguage', lang);
  }

}
