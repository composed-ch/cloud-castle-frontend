import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Vm } from '../../core/models/vm';
import { RawVm, mapVms, toState } from '../mappers/vm-mapper';
import { environment } from '../../../environments/environment';

import { State } from '../models/state';

@Injectable({ providedIn: 'root' })
export class VmApi {
  private http = inject(HttpClient);

  getVms(): Observable<Vm[]> {
    const data$ = this.http.get<RawVm[]>(`${environment.backendUrl}/instances`);
    return data$.pipe(
      map(mapVms)
    );
  }

  sync(id: string): Observable<{ state: State }> {
    return this.http.get<{ state: string }>(`${environment.backendUrl}/instance/${id}/state`).pipe(
      map(response => ({
        state: toState(response.state)
      }))
    );
  }

  start(id: string): Observable<void> {
    return this.http.get<void>(`${environment.backendUrl}/instance/${id}/start`);
  }

  stop(id: string): Observable<void> {
    return this.http.get<void>(`${environment.backendUrl}/instance/${id}/stop`);
  }
}
