import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { VmApi } from '../../core/services/vm-api';
import { VmCard } from '../../shared/vm-card/vm-card';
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./dashboard-page.css']
})
export class DashboardPage {
  private vmApi = inject(VmApi);

  readonly vms = rxResource({ stream: () => this.vmApi.getVms(), defaultValue: [] });

}