import type { Mock, MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { By } from '@angular/platform-browser';
import { MatTooltip } from '@angular/material/tooltip';
import { VmCard } from './vm-card';
import { VmApi } from '../../core/services/vm-api';
import { Vm } from '../../core/models/vm';
import { State } from '../../core/models/state';

describe('VmCard', () => {
  let fixture: ComponentFixture<VmCard>;
  let vmApi: MockedObject<Pick<VmApi, 'startAndWatch' | 'stopAndWatch' | 'sync'>>;
  let snackOpen: Mock;
  let vm: Vm;

  beforeEach(async () => {
    vmApi = { startAndWatch: vi.fn(), stopAndWatch: vi.fn(), sync: vi.fn() };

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

  function button(label: string): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
  }

  function clickStart() {
    button('START').click();
    fixture.detectChanges();
  }

  function useTranslations(translations: Record<string, string>) {
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', translations);
    translate.use('en');
    fixture.detectChanges();
  }

  function setState(state: State) {
    fixture.componentRef.setInput('vm', { ...vm, state });
    fixture.detectChanges();
  }

  it('shows the labels as tooltip on the card title', () => {
    useTranslations({ LABEL_CONTEXT: 'Context', LABEL_GROUP: 'Group', LABEL_OWNER: 'Owner' });
    const title = fixture.debugElement.query(By.css('mat-card-title'));

    expect(title.injector.get(MatTooltip).message).toBe(
      'Context: ict‑101\nGroup: class‑a\nOwner: alice',
    );
  });

  it('hides the decorative image from screen readers', () => {
    expect(fixture.nativeElement.querySelector('img').getAttribute('alt')).toBe('');
  });

  it('shows the IP address', () => {
    useTranslations({ IP_ADDRESS: 'IP: {{ip}}' });

    expect(fixture.nativeElement.querySelector('mat-card-subtitle').textContent).toContain(
      'IP: 10.0.0.1',
    );
  });

  it('says so when the VM has no public IP', () => {
    fixture.componentRef.setInput('vm', { ...vm, ip: null });
    fixture.detectChanges();

    const subtitle = fixture.nativeElement.querySelector('mat-card-subtitle').textContent;
    expect(subtitle).toContain('NO_PUBLIC_IP');
    expect(subtitle).not.toContain('IP_ADDRESS');
  });

  it('disables Stop while a start is in progress (B5)', () => {
    vmApi.startAndWatch.mockReturnValue(new Subject<State>());

    clickStart();

    expect(button('STOP').disabled).toBe(true);
  });

  it('disables Start while a stop is in progress (B5)', () => {
    vmApi.stopAndWatch.mockReturnValue(new Subject<State>());
    setState(State.Running);

    button('STOP').click();
    fixture.detectChanges();

    expect(button('START').disabled).toBe(true);
  });

  it('disables Start but not Stop when the VM is running (B5)', () => {
    setState(State.Running);

    expect(button('START').disabled).toBe(true);
    expect(button('STOP').disabled).toBe(false);
  });

  it('disables Stop but not Start when the VM is stopped (B5)', () => {
    setState(State.Stopped);

    expect(button('START').disabled).toBe(false);
    expect(button('STOP').disabled).toBe(true);
  });

  it('shows the states reported while the VM starts', () => {
    const states = new Subject<State>();
    vmApi.startAndWatch.mockReturnValue(states);

    clickStart();
    states.next(State.Starting);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('STARTING');
    expect(button('START').disabled).toBe(true);
  });

  it('ends the start action once the VM is running', () => {
    vmApi.startAndWatch.mockReturnValue(of(State.Starting, State.Running));

    clickStart();

    expect(button('START').querySelector('mat-progress-spinner')).toBeNull();
    expect(button('STOP').disabled).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('RUNNING');
  });

  it('keeps the new state locally instead of changing the vm passed in', () => {
    vmApi.startAndWatch.mockReturnValue(of(State.Running));

    clickStart();

    expect(fixture.nativeElement.textContent).toContain('RUNNING');
    expect(vm.state).toBe(State.Stopped);
  });

  it('re-enables the start button when watching ends before a final state (B1)', () => {
    vmApi.startAndWatch.mockReturnValue(of(State.Starting));

    clickStart();

    expect(button('START').disabled).toBe(false);
  });

  it('stops watching when the card is destroyed (B2)', () => {
    const states = new Subject<State>();
    vmApi.startAndWatch.mockReturnValue(states);

    clickStart();
    fixture.destroy();

    expect(states.observed).toBe(false);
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
        vmApi.startAndWatch.mockReturnValue(httpError(status));

        clickStart();

        expect(snackOpen).toHaveBeenCalledExactlyOnceWith(key, 'CLOSE', expect.anything());
        expect(button('START').disabled).toBe(false);
      });
    }

    it('shows no message on 401, which the interceptor handles', () => {
      vmApi.startAndWatch.mockReturnValue(httpError(401));

      clickStart();

      expect(snackOpen).not.toHaveBeenCalled();
    });

    it('shows a message when stop fails', () => {
      vmApi.stopAndWatch.mockReturnValue(httpError(500));
      setState(State.Running);

      button('STOP').click();

      expect(snackOpen).toHaveBeenCalledExactlyOnceWith(
        'VM_ACTION_FAILED',
        'CLOSE',
        expect.anything(),
      );
    });

    it('shows a message when sync fails', () => {
      vmApi.sync.mockReturnValue(httpError(403));

      button('SYNC').click();

      expect(snackOpen).toHaveBeenCalledExactlyOnceWith(
        'VM_ACTION_FORBIDDEN',
        'CLOSE',
        expect.anything(),
      );
    });

    it('shows a message and re-enables Start when watching fails', () => {
      const states = new Subject<State>();
      vmApi.startAndWatch.mockReturnValue(states);

      clickStart();
      states.next(State.Starting);
      states.error(new HttpErrorResponse({ status: 500 }));
      fixture.detectChanges();

      expect(snackOpen).toHaveBeenCalledExactlyOnceWith(
        'VM_ACTION_FAILED',
        'CLOSE',
        expect.anything(),
      );
      expect(button('START').disabled).toBe(false);
    });
  });
});
