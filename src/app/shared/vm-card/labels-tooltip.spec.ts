import { labelsTooltip } from './labels-tooltip';
import { Vm } from '../../core/models/vm.model';

describe('labelsTooltip', () => {
  const allLabels: Vm['labels'] = { context: 'ict-101', group: 'class-a', owner: 'alice' };

  it('includes all labels when none are missing', () => {
    expect(labelsTooltip(allLabels)).toBe('Context: ict‑101\nGroup: class‑a\nOwner: alice');
  });

  it('omits only the missing ones when some labels are missing', () => {
    expect(labelsTooltip({ owner: 'alice' } as Vm['labels'])).toBe('Owner: alice');
  });

  it('returns an empty string when all labels are missing', () => {
    expect(labelsTooltip({} as Vm['labels'])).toBe('');
  });
});
