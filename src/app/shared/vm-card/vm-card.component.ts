import { Component, DestroyRef, Input, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, interval, take, takeWhile, switchMap } from 'rxjs';

import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { VmService } from '../../core/services/vm.service';
import { Vm } from '../../core/models/vm.model';
import { State } from '../../core/models/state.enum';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { labelsTooltip } from './labels-tooltip';

@Component({
  selector: 'app-vm-card',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './vm-card.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./vm-card.component.css']
})
export class VmCardComponent {
  @Input() vm!: Vm;
  pollingAction: 'start' | 'stop' | null = null;
  readonly labelsTooltip = labelsTooltip;
  constructor(
    private vmService: VmService,
    private destroyRef: DestroyRef,
    private snackBar: MatSnackBar,
    private translate: TranslateService
  ) { }

  get canStart(): boolean {
    return this.pollingAction === null && this.vm.state !== State.Running;
  }

  get canStop(): boolean {
    return this.pollingAction === null && this.vm.state !== State.Stopped;
  }

  start() {
    this.pollingAction = 'start';
    this.vmService.start(this.vm.id).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.pollVmState();
      },
      error: (err) => {
        this.pollingAction = null;
        this.showError(err);
      }
    });
  }

  stop() {
    this.pollingAction = 'stop';
    this.vmService.stop(this.vm.id).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.pollVmState();
      },
      error: (err) => {
        this.pollingAction = null;
        this.showError(err);
      }
    });
  }

  sync() {
    this.vmService.sync(this.vm.id).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (response) => {
        this.vm.state = response.state;
        if (this.isFinalState(this.vm.state)) this.pollingAction = null;
      },
      error: (err) => this.showError(err)
    });
  }

  private pollVmState() {
    interval(2000).pipe(
      take(120),
      switchMap(() => this.vmService.sync(this.vm.id)),
      takeWhile(response => !this.isFinalState(response.state), true),
      finalize(() => this.pollingAction = null),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: (response) => {
        this.vm.state = response.state;
      },
      error: (err) => this.showError(err)
    });
  }

  private showError(error: unknown) {
    const status = error instanceof HttpErrorResponse ? error.status : undefined;
    if (status === 401) return; // session expired: the unauthorized interceptor redirects to login
    const key = status === 403 ? 'VM_ACTION_FORBIDDEN'
      : status === 404 ? 'VM_NOT_FOUND'
      : 'VM_ACTION_FAILED';
    this.snackBar.open(this.translate.instant(key), this.translate.instant('CLOSE'), {
      duration: 5000,
      panelClass: ['error-snackbar']
    });
  }

  private isFinalState(state: State): boolean {
    return state === State.Running || state === State.Stopped || state === State.Error || state === State.Destroyed;
  }
}
