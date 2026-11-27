import {
  Component,
  DestroyRef,
  ChangeDetectionStrategy,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, interval, take, takeWhile, switchMap } from 'rxjs';

import { NgClass, UpperCasePipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { VmApi } from '../../core/services/vm-api';
import { Vm } from '../../core/models/vm';
import { State } from '../../core/models/state';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { labelsTooltip } from './labels-tooltip';

@Component({
  selector: 'app-vm-card',
  imports: [
    NgClass,
    UpperCasePipe,
    TranslatePipe,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './vm-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './vm-card.css',
})
export class VmCard {
  private vmApi = inject(VmApi);
  private destroyRef = inject(DestroyRef);
  private snackBar = inject(MatSnackBar);
  private translate = inject(TranslateService);

  readonly vm = input.required<Vm>();
  readonly state = linkedSignal(() => this.vm().state);
  readonly pollingAction = signal<'start' | 'stop' | null>(null);
  readonly canStart = computed(
    () => this.pollingAction() === null && this.state() !== State.Running,
  );
  readonly canStop = computed(
    () => this.pollingAction() === null && this.state() !== State.Stopped,
  );
  readonly labelsTooltip = labelsTooltip;

  start() {
    this.pollingAction.set('start');
    this.vmApi
      .start(this.vm().id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.pollVmState();
        },
        error: (err) => {
          this.pollingAction.set(null);
          this.showError(err);
        },
      });
  }

  stop() {
    this.pollingAction.set('stop');
    this.vmApi
      .stop(this.vm().id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.pollVmState();
        },
        error: (err) => {
          this.pollingAction.set(null);
          this.showError(err);
        },
      });
  }

  sync() {
    this.vmApi
      .sync(this.vm().id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.state.set(response.state);
          if (this.isFinalState(response.state)) this.pollingAction.set(null);
        },
        error: (err) => this.showError(err),
      });
  }

  private pollVmState() {
    interval(2000)
      .pipe(
        take(120),
        switchMap(() => this.vmApi.sync(this.vm().id)),
        takeWhile((response) => !this.isFinalState(response.state), true),
        finalize(() => this.pollingAction.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.state.set(response.state);
        },
        error: (err) => this.showError(err),
      });
  }

  private showError(error: unknown) {
    const status = error instanceof HttpErrorResponse ? error.status : undefined;
    if (status === 401) return; // session expired: the unauthorized interceptor redirects to login
    const key =
      status === 403 ? 'VM_ACTION_FORBIDDEN' : status === 404 ? 'VM_NOT_FOUND' : 'VM_ACTION_FAILED';
    this.snackBar.open(this.translate.instant(key), this.translate.instant('CLOSE'), {
      duration: 5000,
      panelClass: ['error-snackbar'],
    });
  }

  private isFinalState(state: State): boolean {
    return (
      state === State.Running ||
      state === State.Stopped ||
      state === State.Error ||
      state === State.Destroyed
    );
  }
}
