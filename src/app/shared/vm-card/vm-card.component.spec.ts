import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { TranslateModule } from '@ngx-translate/core';
import { By } from '@angular/platform-browser';
import { MatTooltip } from '@angular/material/tooltip';
import { VmCardComponent } from './vm-card.component';
import { VmService } from '../../core/services/vm.service';
import { Vm } from '../../core/models/vm.model';
import { State } from '../../core/models/state.enum';

describe('VmCardComponent', () => {
  let fixture: ComponentFixture<VmCardComponent>;
  let vmService: jasmine.SpyObj<VmService>;

  const POLL_INTERVAL_MS = 2000;
  const MAX_POLLS = 120;

  beforeEach(async () => {
    vmService = jasmine.createSpyObj<VmService>('VmService', ['start', 'stop', 'sync']);
    vmService.start.and.returnValue(of(undefined));
    vmService.stop.and.returnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [VmCardComponent, TranslateModule.forRoot()],
      providers: [{ provide: VmService, useValue: vmService }],
    }).compileComponents();

    fixture = TestBed.createComponent(VmCardComponent);
    fixture.componentInstance.vm = {
      id: 'vm-1',
      name: 'sv-01',
      ip: '10.0.0.1',
      state: State.Stopped,
      labels: { context: 'ict-101', group: 'class-a', owner: 'alice' },
    };
    fixture.detectChanges();
  });

  function button(label: string): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
  }

  function clickStart() {
    button('Start VM').click();
    fixture.detectChanges();
  }

  function setState(state: State) {
    fixture.componentInstance.vm.state = state;
    fixture.detectChanges();
  }

  it('shows the labels as tooltip on the card title', () => {
    const title = fixture.debugElement.query(By.css('mat-card-title'));

    expect(title.injector.get(MatTooltip).message).toBe('Context: ict‑101\nGroup: class‑a\nOwner: alice');
  });

  it('disables Stop while a start is in progress (B5)', () => {
    vmService.start.and.returnValue(new Subject<void>());

    clickStart();

    expect(button('Stop VM').disabled).toBeTrue();
  });

  it('disables Start while a stop is in progress (B5)', () => {
    vmService.stop.and.returnValue(new Subject<void>());
    setState(State.Running);

    button('Stop VM').click();
    fixture.detectChanges();

    expect(button('Start VM').disabled).toBeTrue();
  });

  it('disables Start but not Stop when the VM is running (B5)', () => {
    setState(State.Running);

    expect(button('Start VM').disabled).toBeTrue();
    expect(button('Stop VM').disabled).toBeFalse();
  });

  it('disables Stop but not Start when the VM is stopped (B5)', () => {
    setState(State.Stopped);

    expect(button('Start VM').disabled).toBeFalse();
    expect(button('Stop VM').disabled).toBeTrue();
  });

  it('ends the start action once the VM is running', fakeAsync(() => {
    vmService.sync.and.returnValue(of({ state: State.Running }));

    clickStart();
    expect(button('Start VM').disabled).toBeTrue();

    tick(POLL_INTERVAL_MS);
    fixture.detectChanges();

    expect(button('Start VM').querySelector('mat-progress-spinner')).toBeNull();
    expect(button('Stop VM').disabled).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('RUNNING');
  }));

  it('re-enables the start button when the VM never reaches a final state (B1)', fakeAsync(() => {
    vmService.sync.and.returnValue(of({ state: State.Starting }));

    clickStart();
    tick(POLL_INTERVAL_MS * MAX_POLLS);
    fixture.detectChanges();

    expect(vmService.sync).toHaveBeenCalledTimes(MAX_POLLS);
    expect(button('Start VM').disabled).toBeFalse();

    tick(POLL_INTERVAL_MS * 10);
    expect(vmService.sync).toHaveBeenCalledTimes(MAX_POLLS);
  }));

  it('stops polling when the card is destroyed (B2)', fakeAsync(() => {
    vmService.sync.and.returnValue(of({ state: State.Starting }));

    clickStart();
    tick(POLL_INTERVAL_MS);
    expect(vmService.sync).toHaveBeenCalledTimes(1);

    fixture.destroy();
    tick(POLL_INTERVAL_MS * 5);

    expect(vmService.sync).toHaveBeenCalledTimes(1);
  }));

  it('does not start polling when destroyed while the start request is pending (B2)', fakeAsync(() => {
    const startResponse = new Subject<void>();
    vmService.start.and.returnValue(startResponse);
    vmService.sync.and.returnValue(of({ state: State.Starting }));

    clickStart();
    fixture.destroy();
    startResponse.next();
    tick(POLL_INTERVAL_MS * 5);

    expect(vmService.sync).not.toHaveBeenCalled();
  }));
});
