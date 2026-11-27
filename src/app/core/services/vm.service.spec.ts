import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { VmService } from './vm.service';
import { State } from '../models/state.enum';
import { environment } from '../../../environments/environment';

describe('VmService.sync', () => {
  const stateUrl = `${environment.backendUrl}/instance/vm-1/state`;
  let service: VmService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withXhr()), provideHttpClientTesting()],
    });
    service = TestBed.inject(VmService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  function syncWith(state: unknown): State | undefined {
    let result: State | undefined;
    service.sync('vm-1').subscribe(r => result = r.state);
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
