import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Subject, of, throwError } from 'rxjs';
import { DashboardPageComponent } from './dashboard-page.component';
import { VmService } from '../../core/services/vm.service';
import { Vm } from '../../core/models/vm.model';
import { State } from '../../core/models/state.enum';

describe('DashboardPageComponent', () => {
  let fixture: ComponentFixture<DashboardPageComponent>;
  let vmService: MockedObject<Pick<VmService, 'getVms' | 'start' | 'stop' | 'sync'>>;

  const vm = (id: string): Vm => ({
    id,
    name: `sv-${id}`,
    ip: '10.0.0.1',
    state: State.Stopped,
    labels: { context: 'ict-101', group: 'class-a', owner: 'alice' },
  });

  beforeEach(async () => {
    vmService = { getVms: vi.fn(), start: vi.fn(), stop: vi.fn(), sync: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [provideTranslateService(), { provide: VmService, useValue: vmService }],
    }).compileComponents();
  });

  function render() {
    fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function cards(el: HTMLElement) {
    return el.querySelectorAll('app-vm-card');
  }

  it('shows one card per VM', () => {
    vmService.getVms.mockReturnValue(of([vm('1'), vm('2')]));

    const el = render();

    expect(cards(el).length).toBe(2);
    expect(el.textContent).not.toContain('NO_VMS');
  });

  it('shows a loading indicator while the VMs are loading (B7)', () => {
    vmService.getVms.mockReturnValue(new Subject<Vm[]>());

    const el = render();

    expect(el.querySelector('mat-progress-spinner')).not.toBeNull();
    expect(el.textContent).not.toContain('NO_VMS');
  });

  it('says so when the user has no VMs (B7)', () => {
    vmService.getVms.mockReturnValue(of([]));

    const el = render();

    expect(el.textContent).toContain('NO_VMS');
    expect(el.querySelector('mat-progress-spinner')).toBeNull();
  });

  it('shows an error message when loading fails (B7)', () => {
    vmService.getVms.mockReturnValue(throwError(() => new Error('500')));

    const el = render();

    expect(el.textContent).toContain('DASHBOARD_LOAD_ERROR');
    expect(el.textContent).not.toContain('NO_VMS');
    expect(el.querySelector('mat-progress-spinner')).toBeNull();
  });

  it('loads again when the user retries after an error (B7)', () => {
    vmService.getVms.mockReturnValue(throwError(() => new Error('500')));
    const el = render();

    vmService.getVms.mockReturnValue(of([vm('1')]));
    el.querySelector<HTMLButtonElement>('button.retry')!.click();
    fixture.detectChanges();

    expect(cards(el).length).toBe(1);
    expect(el.textContent).not.toContain('DASHBOARD_LOAD_ERROR');
  });
});
