import { Component, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { VmApi } from '../../core/services/vm-api';
import { VmCard } from '../../shared/vm-card/vm-card';
import { Vm } from '../../core/models/vm';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { TranslatePipe } from '@ngx-translate/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';


@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    TranslatePipe,
    VmCard,
    MatSlideToggleModule,
    MatButtonModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './dashboard-page.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./dashboard-page.css']
})
export class DashboardPage implements OnInit {
  private vmApi = inject(VmApi);

  vms: Vm[] = [];
  status: 'loading' | 'loaded' | 'error' = 'loading';

  ngOnInit() {
    this.load();
  }

  load() {
    this.status = 'loading';
    this.vmApi.getVms().subscribe({
      next: data => {
        this.vms = data;
        this.status = 'loaded';
      },
      error: () => {
        this.status = 'error';
      }
    });
  }

}