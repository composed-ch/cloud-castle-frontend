import { Injectable, inject } from '@angular/core';
import { Observable, interval, map, switchMap, take, takeWhile } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Vm } from '../../core/models/vm';
import { RawVm, mapVms, toState } from '../mappers/vm-mapper';
import { environment } from '../../../environments/environment';
import { State, isFinalState } from '../models/state';

const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 120;

@Injectable({ providedIn: 'root' })
export class VmApi {
  private http = inject(HttpClient);

  getVms(): Observable<Vm[]> {
    const data$ = this.http.get<RawVm[]>(`${environment.backendUrl}/instances`);
    return data$.pipe(map(mapVms));
  }

  sync(id: string): Observable<{ state: State }> {
    return this.http.get<{ state: string }>(`${environment.backendUrl}/instance/${id}/state`).pipe(
      map((response) => ({
        state: toState(response.state),
      })),
    );
  }

  start(id: string): Observable<void> {
    return this.http.post<void>(`${environment.backendUrl}/instance/${id}/start`, null);
  }

  stop(id: string): Observable<void> {
    return this.http.post<void>(`${environment.backendUrl}/instance/${id}/stop`, null);
  }

  startAndWatch(id: string): Observable<State> {
    return this.start(id).pipe(switchMap(() => this.watchState(id)));
  }

  stopAndWatch(id: string): Observable<State> {
    return this.stop(id).pipe(switchMap(() => this.watchState(id)));
  }

  private watchState(id: string): Observable<State> {
    return interval(POLL_INTERVAL_MS).pipe(
      take(MAX_POLLS),
      switchMap(() => this.sync(id)),
      map((response) => response.state),
      takeWhile((state) => !isFinalState(state), true),
    );
  }
}
