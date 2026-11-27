import { Vm } from '../../core/models/vm.model';

const NON_BREAKING_HYPHEN = '\u2011';

function noBreak(value: string): string {
  return value.replace(/-/g, NON_BREAKING_HYPHEN);
}

export function labelsTooltip(labels: Vm['labels']): string {
  const lines: string[] = [];
  if (labels.context) lines.push(`Context: ${noBreak(labels.context)}`);
  if (labels.group) lines.push(`Group: ${noBreak(labels.group)}`);
  if (labels.owner) lines.push(`Owner: ${noBreak(labels.owner)}`);
  return lines.join('\n');
}
