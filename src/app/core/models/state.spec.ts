import { State, isFinalState } from './state';

describe('isFinalState', () => {
  for (const state of [State.Running, State.Stopped, State.Error, State.Destroyed]) {
    it(`treats ${state} as final`, () => {
      expect(isFinalState(state)).toBe(true);
    });
  }

  for (const state of [
    State.Starting,
    State.Stopping,
    State.Migrating,
    State.Destroying,
    State.Expunging,
  ]) {
    it(`keeps waiting while ${state}`, () => {
      expect(isFinalState(state)).toBe(false);
    });
  }
});
