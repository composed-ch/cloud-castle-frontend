import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Subject, of, throwError } from 'rxjs';
import { DashboardPage } from './dashboard-page';
import { VmApi } from '../../core/services/vm-api';
import { Vm } from '../../core/models/vm';
import { State } from '../../core/models/state';

describe('DashboardPage', () => {
  let fixture: ComponentFixture<DashboardPage>;
  let vmApi: MockedObject<Pick<VmApi, 'getVms' | 'start' | 'stop' | 'sync'>>;

  const vm = (id: string): Vm => ({
    id,
    name: `sv-${id}`,
    ip: '10.0.0.1',
    state: State.Stopped,
    labels: { context: 'ict-101', group: 'class-a', owner: 'alice' },
  });

  beforeEach(async () => {
    vmApi = { getVms: vi.fn(), start: vi.fn(), stop: vi.fn(), sync: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [provideTranslateService(), { provide: VmApi, useValue: vmApi }],
    }).compileComponents();
  });

  function render() {
    fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function cards(el: HTMLElement) {
    return el.querySelectorAll('app-vm-card');
  }

  it('shows one card per VM', () => {
    vmApi.getVms.mockReturnValue(of([vm('1'), vm('2')]));

    const el = render();

    expect(cards(el).length).toBe(2);
    expect(el.textContent).not.toContain('NO_VMS');
  });

  it('shows a loading indicator while the VMs are loading (B7)', () => {
    vmApi.getVms.mockReturnValue(new Subject<Vm[]>());

    const el = render();

    expect(el.querySelector('mat-progress-spinner')).not.toBeNull();
    expect(el.textContent).not.toContain('NO_VMS');
  });

  it('shows the cards once VMs that took a while to load arrive', async () => {
    const response = new Subject<Vm[]>();
    vmApi.getVms.mockReturnValue(response);
    const el = render();

    response.next([vm('1'), vm('2')]);
    response.complete();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(cards(el).length).toBe(2);
    expect(el.querySelector('mat-progress-spinner')).toBeNull();
  });

  it('says so when the user has no VMs (B7)', () => {
    vmApi.getVms.mockReturnValue(of([]));

    const el = render();

    expect(el.textContent).toContain('NO_VMS');
    expect(el.querySelector('mat-progress-spinner')).toBeNull();
  });

  it('shows an error message when loading fails (B7)', () => {
    vmApi.getVms.mockReturnValue(throwError(() => new Error('500')));

    const el = render();

    expect(el.textContent).toContain('DASHBOARD_LOAD_ERROR');
    expect(el.textContent).not.toContain('NO_VMS');
    expect(el.querySelector('mat-progress-spinner')).toBeNull();
  });

  it('loads again when the user retries after an error (B7)', () => {
    vmApi.getVms.mockReturnValue(throwError(() => new Error('500')));
    const el = render();

    vmApi.getVms.mockReturnValue(of([vm('1')]));
    el.querySelector<HTMLButtonElement>('button.retry')!.click();
    fixture.detectChanges();

    expect(cards(el).length).toBe(1);
    expect(el.textContent).not.toContain('DASHBOARD_LOAD_ERROR');
  });
});
