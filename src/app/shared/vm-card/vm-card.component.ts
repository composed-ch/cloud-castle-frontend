import { Component, DestroyRef, Input } from '@angular/core';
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
import { TranslateModule } from '@ngx-translate/core';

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
  styleUrls: ['./vm-card.component.css']
})
export class VmCardComponent {
  @Input() vm!: Vm;
  pollingAction: 'start' | 'stop' | null = null;
  constructor(private vmService: VmService, private destroyRef: DestroyRef) { }

  start() {
    this.pollingAction = 'start';
    this.vmService.start(this.vm.id).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: () => {
        this.pollVmState();
      },
      error: (_err) => {
        this.pollingAction = null;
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
      error: (_err) => {
        this.pollingAction = null;
      }
    });
  }

  sync() {
    this.vmService.sync(this.vm.id).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((response) => {
      this.vm.state = response.state;
      if (this.isFinalState(this.vm.state)) this.pollingAction = null;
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
      error: (err) => {
        console.error(`Polling error ${this.vm.name}`, err);
      }
    });
  }

  private isFinalState(state: State): boolean {
    return state === State.Running || state === State.Stopped || state === State.Error || state === State.Destroyed;
  }

  getLabelsTooltip(vm: Vm): string {
    const lines: string[] = [];
    if (vm.labels.context) lines.push(`Context: ${vm.labels.context.replace(/-/g, '‑')}`); // non-breaking hyphen (U+2011)
    if (vm.labels.group) lines.push(`Group: ${vm.labels.group.replace(/-/g, '‑')}`);
    if (vm.labels.owner) lines.push(`Owner: ${vm.labels.owner.replace(/-/g, '‑')}`);
    return lines.join('\n');
  }
}
