import { State } from './state';

export interface Vm {
  id: string;
  name: string;
  labels: {
    context?: string;
    group?: string;
    owner?: string;
  };
  ip: string | null;
  state: State;
}
