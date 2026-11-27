import { Vm } from '../models/vm';
import { State } from '../models/state';

export interface RawVm {
    id: string;
    name: string;
    labels?: Vm['labels'] | null;
    ip?: string | null;
    state?: string;
}

function isState(value: unknown): value is State {
    return (Object.values(State) as unknown[]).includes(value);
}

export function toState(value: unknown): State {
    return isState(value) ? value : State.Error;
}

function toIp(value: unknown): string | null {
    return typeof value === 'string' && value !== '' && value !== '<nil>' ? value : null;
}

export function mapVm(raw: RawVm): Vm {
    return {
        id: raw.id,
        name: raw.name,
        labels: raw.labels ?? {},
        ip: toIp(raw.ip),
        state: toState(raw.state)
    };
}

export function mapVms(rawArray: RawVm[]): Vm[] {
    return rawArray.map(mapVm);
}