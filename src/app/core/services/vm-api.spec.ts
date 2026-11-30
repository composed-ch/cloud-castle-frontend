import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { VmApi } from './vm-api';
import { State } from '../models/state';
import { environment } from '../../../environments/environment';

describe('VmApi.sync', () => {
  const stateUrl = `${environment.backendUrl}/instance/vm-1/state`;
  let service: VmApi;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VmApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  function syncWith(state: unknown): State | undefined {
    let result: State | undefined;
    service.sync('vm-1').subscribe((r) => (result = r.state));
    httpMock.expectOne(stateUrl).flush({ state });
    return result;
  }

  it('returns a known state as is', () => {
    expect(syncWith('running')).toBe(State.Running);
  });

  it('maps an unknown state to error, like the VM list does', () => {
    expect(syncWith('hibernating')).toBe(State.Error);
  });
});

describe('VmApi watching start and stop', () => {
  const vmUrl = `${environment.backendUrl}/instance/vm-1`;
  const POLL_INTERVAL_MS = 2000;
  const MAX_POLLS = 120;
  let service: VmApi;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(VmApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
  });

  function watch(states$: Observable<State>) {
    const result = { states: [] as State[], completed: false, error: undefined as unknown };
    const subscription = states$.subscribe({
      next: (state) => result.states.push(state),
      complete: () => (result.completed = true),
      error: (error) => (result.error = error),
    });
    return { result, subscription };
  }

  function poll(state: string) {
    vi.advanceTimersByTime(POLL_INTERVAL_MS);
    httpMock.expectOne(`${vmUrl}/state`).flush({ state });
  }

  function expectNoMorePolls() {
    vi.advanceTimersByTime(POLL_INTERVAL_MS * 10);
    httpMock.expectNone(`${vmUrl}/state`);
  }

  it('starts the VM, then reports its state until it is running', () => {
    const { result } = watch(service.startAndWatch('vm-1'));
    httpMock.expectOne({ method: 'POST', url: `${vmUrl}/start` }).flush(null);

    poll('starting');
    poll('running');

    expect(result.states).toEqual([State.Starting, State.Running]);
    expect(result.completed).toBe(true);
    expectNoMorePolls();
  });

  it('stops the VM, then reports its state until it is stopped', () => {
    const { result } = watch(service.stopAndWatch('vm-1'));
    httpMock.expectOne({ method: 'POST', url: `${vmUrl}/stop` }).flush(null);

    poll('stopping');
    poll('stopped');

    expect(result.states).toEqual([State.Stopping, State.Stopped]);
    expect(result.completed).toBe(true);
    expectNoMorePolls();
  });

  it('gives up when the VM never reaches a final state (B1)', () => {
    const { result } = watch(service.startAndWatch('vm-1'));
    httpMock.expectOne({ method: 'POST', url: `${vmUrl}/start` }).flush(null);

    for (let i = 0; i < MAX_POLLS; i++) poll('starting');

    expect(result.completed).toBe(true);
    expectNoMorePolls();
  });

  it('does not poll when the start request fails', () => {
    const { result } = watch(service.startAndWatch('vm-1'));
    httpMock
      .expectOne({ method: 'POST', url: `${vmUrl}/start` })
      .flush(null, { status: 500, statusText: 'Server Error' });

    expect(result.error).toBeDefined();
    expectNoMorePolls();
  });

  it('reports a failing poll and stops polling', () => {
    const { result } = watch(service.startAndWatch('vm-1'));
    httpMock.expectOne({ method: 'POST', url: `${vmUrl}/start` }).flush(null);

    vi.advanceTimersByTime(POLL_INTERVAL_MS);
    httpMock.expectOne(`${vmUrl}/state`).flush(null, { status: 500, statusText: 'Server Error' });

    expect(result.error).toBeDefined();
    expectNoMorePolls();
  });

  it('stops polling when nobody listens any more (B2)', () => {
    const { subscription } = watch(service.startAndWatch('vm-1'));
    httpMock.expectOne({ method: 'POST', url: `${vmUrl}/start` }).flush(null);
    poll('starting');

    subscription.unsubscribe();

    expectNoMorePolls();
  });
});
