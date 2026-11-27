import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { VmService } from '../../core/services/vm.service';
import { VmCardComponent } from '../../shared/vm-card/vm-card.component';
import { Vm } from '../../core/models/vm.model';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { TranslateModule } from '@ngx-translate/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';


@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    TranslateModule,
    VmCardComponent,
    MatSlideToggleModule,
    MatButtonModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './dashboard-page.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./dashboard-page.component.css']
})
export class DashboardPageComponent implements OnInit {
  vms: Vm[] = [];
  status: 'loading' | 'loaded' | 'error' = 'loading';

  constructor(private vmService: VmService) { }

  ngOnInit() {
    this.load();
  }

  load() {
    this.status = 'loading';
    this.vmService.getVms().subscribe({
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