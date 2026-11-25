/*
 * AttoXP two-scene abstract transition system. This is NOT production code.
 * Finite bounds make exhaustive state exploration possible and explicit.
 * This policy models event ownership, asynchronous admission/drain,
 * revocation, terminal closure, and the UI-thread fence.
 */
export const BOUNDS = Object.freeze({scenes: 2, capacity: 2, generation: 2, revision: 2});

export function initialState() {
  return {scenes: Array.from({length: BOUNDS.scenes}, () => ({
    phase: 'open', generation: 1, authorized: true, revision: 0, queue: []
  }))};
}

export function actions() {
  const all = [];
  for (let scene = 0; scene < BOUNDS.scenes; scene++) {
    for (let tokenScene = 0; tokenScene < BOUNDS.scenes; tokenScene++) {
      for (let tokenGeneration = 1; tokenGeneration <= BOUNDS.generation; tokenGeneration++) {
        all.push({kind: 'press', scene, tokenScene, tokenGeneration});
      }
    }
    for (const uiThread of [false, true]) all.push({kind: 'drain', scene, uiThread});
    for (const kind of ['revoke', 'issue', 'close', 'quarantine']) all.push({kind, scene});
  }
  return all;
}

const clone = state => JSON.parse(JSON.stringify(state));

export function transition(state, action, mutant = '') {
  const next = clone(state);
  const s = next.scenes[action.scene];
  if (!s) throw new RangeError('scene');
  let status = 'NOOP';
  let event = null;
  switch (action.kind) {
    case 'press': {
      if (s.phase !== 'open') { status = 'CLOSED'; break; }
      const valid = (mutant === 'cross-scene-admission' || action.tokenScene === action.scene) &&
        action.tokenGeneration === s.generation && s.authorized;
      if (!valid) { status = 'DENIED'; break; }
      if (s.queue.length === BOUNDS.capacity) { status = 'QUOTA'; break; }
      s.queue.push({origin: action.tokenScene, generation: action.tokenGeneration});
      status = 'ADMITTED';
      break;
    }
    case 'drain': {
      if (!action.uiThread && mutant !== 'wrong-thread-drain') { status = 'WRONG_THREAD'; break; }
      if (s.phase !== 'open') { status = 'CLOSED'; break; }
      if (!s.queue.length) { status = 'EMPTY'; break; }
      event = s.queue.shift();
      const authorized = s.authorized && event.origin === action.scene &&
        (mutant === 'stale-dispatch' || event.generation === s.generation);
      if (!authorized) { status = 'STALE'; break; }
      if (s.revision === BOUNDS.revision) { status = 'QUOTA'; break; }
      s.revision++;
      status = 'DELIVERED';
      break;
    }
    case 'revoke':
      if (s.phase !== 'open') { status = 'CLOSED'; break; }
      s.authorized = false;
      status = 'REVOKED';
      break;
    case 'issue':
      if (s.phase !== 'open') { status = 'CLOSED'; break; }
      if (s.generation === BOUNDS.generation) { status = 'QUOTA'; break; }
      s.generation++;
      s.authorized = true;
      status = 'ISSUED';
      break;
    case 'close':
    case 'quarantine':
      if (s.phase !== 'open') { status = 'CLOSED'; break; }
      s.phase = action.kind === 'close' ? 'closed' : 'quarantined';
      if (mutant !== 'terminal-leak') {
        s.authorized = false;
        s.queue = [];
      }
      status = 'TERMINAL';
      break;
    default: throw new TypeError('unknown action');
  }
  return {next, status, event};
}
