import { labelsTooltip } from './labels-tooltip';
import { Vm } from '../../core/models/vm';

describe('labelsTooltip', () => {
  const allLabels: Vm['labels'] = { context: 'ict-101', group: 'class-a', owner: 'alice' };
  const names = { context: 'Context', group: 'Group', owner: 'Owner' };

  it('includes all labels when none are missing', () => {
    expect(labelsTooltip(allLabels, names)).toBe('Context: ict‑101\nGroup: class‑a\nOwner: alice');
  });

  it('omits only the missing ones when some labels are missing', () => {
    expect(labelsTooltip({ owner: 'alice' }, names)).toBe('Owner: alice');
  });

  it('returns an empty string when all labels are missing', () => {
    expect(labelsTooltip({}, names)).toBe('');
  });
});
