import { Vm } from '../models/vm.model';
import { State } from '../models/state.enum';

function isState(value: any): value is State {
    return Object.values(State).includes(value);
}

export function toState(value: unknown): State {
    return isState(value) ? value : State.Error;
}

function toIp(value: unknown): string | null {
    return typeof value === 'string' && value !== '' && value !== '<nil>' ? value : null;
}

export function mapVm(raw: any): Vm {
    return {
        id: raw.id,
        name: raw.name,
        labels: raw.labels ?? {},
        ip: toIp(raw.ip),
        state: toState(raw.state)
    };
}

export function mapVms(rawArray: any[]): Vm[] {
    return rawArray.map(mapVm);
}