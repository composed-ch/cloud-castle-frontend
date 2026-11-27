import { Vm } from '../../core/models/vm';

const NON_BREAKING_HYPHEN = '\u2011';

export type LabelNames = Record<keyof Vm['labels'], string>;

function noBreak(value: string): string {
  return value.replace(/-/g, NON_BREAKING_HYPHEN);
}

export function labelsTooltip(labels: Vm['labels'], names: LabelNames): string {
  const lines: string[] = [];
  if (labels.context) lines.push(`${names.context}: ${noBreak(labels.context)}`);
  if (labels.group) lines.push(`${names.group}: ${noBreak(labels.group)}`);
  if (labels.owner) lines.push(`${names.owner}: ${noBreak(labels.owner)}`);
  return lines.join('\n');
}
