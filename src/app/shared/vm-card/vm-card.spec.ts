import type { Mock, MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideTranslateService } from '@ngx-translate/core';
import { By } from '@angular/platform-browser';
import { MatTooltip } from '@angular/material/tooltip';
import { VmCard } from './vm-card';
import { VmApi } from '../../core/services/vm-api';
import { Vm } from '../../core/models/vm';
import { State } from '../../core/models/state';

describe('VmCard', () => {
  let fixture: ComponentFixture<VmCard>;
  let vmApi: MockedObject<Pick<VmApi, 'start' | 'stop' | 'sync'>>;
  let snackOpen: Mock;
  let vm: Vm;

  const POLL_INTERVAL_MS = 2000;
  const MAX_POLLS = 120;

  beforeEach(async () => {
    vmApi = { start: vi.fn(), stop: vi.fn(), sync: vi.fn() };
    vmApi.start.mockReturnValue(of(undefined));
    vmApi.stop.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [VmCard],
      providers: [provideTranslateService(), { provide: VmApi, useValue: vmApi }],
    }).compileComponents();

    snackOpen = vi.spyOn(MatSnackBar.prototype, 'open').mockReturnValue(undefined!);

    vm = {
      id: 'vm-1',
      name: 'sv-01',
      ip: '10.0.0.1',
      state: State.Stopped,
      labels: { context: 'ict-101', group: 'class-a', owner: 'alice' },
    };
    fixture = TestBed.createComponent(VmCard);
    fixture.componentRef.setInput('vm', vm);
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  function button(label: string): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
  }

  function clickStart() {
    button('Start VM').click();
    fixture.detectChanges();
  }

  function setState(state: State) {
    fixture.componentRef.setInput('vm', { ...vm, state });
    fixture.detectChanges();
  }

  it('shows the labels as tooltip on the card title', () => {
    const title = fixture.debugElement.query(By.css('mat-card-title'));

    expect(title.injector.get(MatTooltip).message).toBe(
      'Context: ict‑101\nGroup: class‑a\nOwner: alice',
    );
  });

  it('hides the decorative image from screen readers', () => {
    expect(fixture.nativeElement.querySelector('img').getAttribute('alt')).toBe('');
  });

  it('shows the IP address', () => {
    expect(fixture.nativeElement.querySelector('mat-card-subtitle').textContent).toContain(
      'IP: 10.0.0.1',
    );
  });

  it('says so when the VM has no public IP', () => {
    fixture.componentRef.setInput('vm', { ...vm, ip: null });
    fixture.detectChanges();

    const subtitle = fixture.nativeElement.querySelector('mat-card-subtitle').textContent;
    expect(subtitle).toContain('NO_PUBLIC_IP');
    expect(subtitle).not.toContain('IP:');
  });

  it('disables Stop while a start is in progress (B5)', () => {
    vmApi.start.mockReturnValue(new Subject<void>());

    clickStart();

    expect(button('Stop VM').disabled).toBe(true);
  });

  it('disables Start while a stop is in progress (B5)', () => {
    vmApi.stop.mockReturnValue(new Subject<void>());
    setState(State.Running);

    button('Stop VM').click();
    fixture.detectChanges();

    expect(button('Start VM').disabled).toBe(true);
  });

  it('disables Start but not Stop when the VM is running (B5)', () => {
    setState(State.Running);

    expect(button('Start VM').disabled).toBe(true);
    expect(button('Stop VM').disabled).toBe(false);
  });

  it('disables Stop but not Start when the VM is stopped (B5)', () => {
    setState(State.Stopped);

    expect(button('Start VM').disabled).toBe(false);
    expect(button('Stop VM').disabled).toBe(true);
  });

  it('ends the start action once the VM is running', () => {
    vi.useFakeTimers();
    vmApi.sync.mockReturnValue(of({ state: State.Running }));

    clickStart();
    expect(button('Start VM').disabled).toBe(true);

    vi.advanceTimersByTime(POLL_INTERVAL_MS);
    fixture.detectChanges();

    expect(button('Start VM').querySelector('mat-progress-spinner')).toBeNull();
    expect(button('Stop VM').disabled).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('RUNNING');
  });

  it('keeps the new state locally instead of changing the vm passed in', () => {
    vi.useFakeTimers();
    vmApi.sync.mockReturnValue(of({ state: State.Running }));

    clickStart();
    vi.advanceTimersByTime(POLL_INTERVAL_MS);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('RUNNING');
    expect(vm.state).toBe(State.Stopped);
  });

  it('re-enables the start button when the VM never reaches a final state (B1)', () => {
    vi.useFakeTimers();
    vmApi.sync.mockReturnValue(of({ state: State.Starting }));

    clickStart();
    vi.advanceTimersByTime(POLL_INTERVAL_MS * MAX_POLLS);
    fixture.detectChanges();

    expect(vmApi.sync).toHaveBeenCalledTimes(MAX_POLLS);
    expect(button('Start VM').disabled).toBe(false);

    vi.advanceTimersByTime(POLL_INTERVAL_MS * 10);
    expect(vmApi.sync).toHaveBeenCalledTimes(MAX_POLLS);
  });

  it('stops polling when the card is destroyed (B2)', () => {
    vi.useFakeTimers();
    vmApi.sync.mockReturnValue(of({ state: State.Starting }));

    clickStart();
    vi.advanceTimersByTime(POLL_INTERVAL_MS);
    expect(vmApi.sync).toHaveBeenCalledTimes(1);

    fixture.destroy();
    vi.advanceTimersByTime(POLL_INTERVAL_MS * 5);

    expect(vmApi.sync).toHaveBeenCalledTimes(1);
  });

  it('does not start polling when destroyed while the start request is pending (B2)', () => {
    vi.useFakeTimers();
    const startResponse = new Subject<void>();
    vmApi.start.mockReturnValue(startResponse);
    vmApi.sync.mockReturnValue(of({ state: State.Starting }));

    clickStart();
    fixture.destroy();
    startResponse.next();
    vi.advanceTimersByTime(POLL_INTERVAL_MS * 5);

    expect(vmApi.sync).not.toHaveBeenCalled();
  });

  describe('error messages (B7)', () => {
    const httpError = (status: number) => throwError(() => new HttpErrorResponse({ status }));

    for (const [status, key] of [
      [403, 'VM_ACTION_FORBIDDEN'],
      [404, 'VM_NOT_FOUND'],
      [500, 'VM_ACTION_FAILED'],
      [0, 'VM_ACTION_FAILED'],
    ] as const) {
      it(`shows ${key} and re-enables Start when start fails with ${status}`, () => {
        vmApi.start.mockReturnValue(httpError(status));

        clickStart();

        expect(snackOpen).toHaveBeenCalledExactlyOnceWith(key, 'CLOSE', expect.anything());
        expect(button('Start VM').disabled).toBe(false);
      });
    }

    it('shows no message on 401, which the interceptor handles', () => {
      vmApi.start.mockReturnValue(httpError(401));

      clickStart();

      expect(snackOpen).not.toHaveBeenCalled();
    });

    it('shows a message when stop fails', () => {
      vmApi.stop.mockReturnValue(httpError(500));
      setState(State.Running);

      button('Stop VM').click();

      expect(snackOpen).toHaveBeenCalledExactlyOnceWith(
        'VM_ACTION_FAILED',
        'CLOSE',
        expect.anything(),
      );
    });

    it('shows a message when sync fails', () => {
      vmApi.sync.mockReturnValue(httpError(403));

      button('Sync VM').click();

      expect(snackOpen).toHaveBeenCalledExactlyOnceWith(
        'VM_ACTION_FORBIDDEN',
        'CLOSE',
        expect.anything(),
      );
    });

    it('shows a message and re-enables Start when polling fails', () => {
      vi.useFakeTimers();
      vmApi.sync.mockReturnValue(httpError(500));

      clickStart();
      vi.advanceTimersByTime(POLL_INTERVAL_MS);
      fixture.detectChanges();

      expect(snackOpen).toHaveBeenCalledExactlyOnceWith(
        'VM_ACTION_FAILED',
        'CLOSE',
        expect.anything(),
      );
      expect(button('Start VM').disabled).toBe(false);
    });
  });
});
