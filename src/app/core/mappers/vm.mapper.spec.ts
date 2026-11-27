import { mapVm } from './vm.mapper';
import { State } from '../models/state.enum';

describe('mapVm', () => {
  const raw = {
    id: 'vm-1',
    name: 'sv-01',
    ip: '10.0.0.1',
    state: 'running',
    labels: { context: 'ict-101', group: 'class-a', owner: 'alice' },
  };

  it('maps a complete VM', () => {
    expect(mapVm(raw)).toEqual({
      id: 'vm-1',
      name: 'sv-01',
      ip: '10.0.0.1',
      state: State.Running,
      labels: { context: 'ict-101', group: 'class-a', owner: 'alice' },
    });
  });

  it('maps an unknown state to error', () => {
    expect(mapVm({ ...raw, state: 'hibernating' }).state).toBe(State.Error);
  });

  it('uses empty labels when the VM has no labels field', () => {
    const { labels, ...withoutLabels } = raw;

    expect(mapVm(withoutLabels).labels).toEqual({});
  });

  it('uses empty labels when labels is null', () => {
    expect(mapVm({ ...raw, labels: null }).labels).toEqual({});
  });

  for (const ip of ['<nil>', '', null, undefined]) {
    it(`maps ip ${JSON.stringify(ip)} to null (no public IP)`, () => {
      expect(mapVm({ ...raw, ip }).ip).toBeNull();
    });
  }
});
