import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'app-password-toggle',
  imports: [MatIconButton, MatIcon],
  template: `
    <button
      mat-icon-button
      type="button"
      [attr.aria-label]="label()"
      [attr.aria-pressed]="visible()"
      (click)="toggle()"
    >
      <mat-icon>{{ visible() ? 'visibility_off' : 'visibility' }}</mat-icon>
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordToggle {
  readonly input = input.required<HTMLInputElement>();
  readonly label = input.required<string>();
  readonly visible = signal(false);

  toggle() {
    this.visible.update((visible) => !visible);
    this.input().type = this.visible() ? 'text' : 'password';
  }
}
