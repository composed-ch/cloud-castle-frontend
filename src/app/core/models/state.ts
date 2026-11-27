export enum State {
  Expunging = 'expunging',
  Starting = 'starting',
  Destroying = 'destroying',
  Running = 'running',
  Stopping = 'stopping',
  Stopped = 'stopped',
  Migrating = 'migrating',
  Error = 'error',
  Destroyed = 'destroyed',
}

const FINAL_STATES: readonly State[] = [State.Running, State.Stopped, State.Error, State.Destroyed];

export function isFinalState(state: State): boolean {
  return FINAL_STATES.includes(state);
}
