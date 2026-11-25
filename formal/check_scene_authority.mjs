#!/usr/bin/env node
/* Exhaustive finite-state safety checking with named counterexample traces. */
import assert from 'node:assert/strict';
import {actions, BOUNDS, initialState, transition} from './scene_authority.mjs';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const key = state => JSON.stringify(state);
const failures = Object.freeze({
  'wrong-thread-drain': 'UI_THREAD_FENCE',
  'stale-dispatch': 'STALE_GENERATION_FENCE',
  'terminal-leak': 'TERMINAL_REVOCATION',
  'cross-scene-admission': 'SCENE_OWNERSHIP'
});

function violation(before, action, result) {
  const after = result.next;
  const old = before.scenes[action.scene];
  const now = after.scenes[action.scene];
  const rest = 1 - action.scene;
  if (!same(before.scenes[rest], after.scenes[rest])) return 'SCENE_ISOLATION';
  for (let i = 0; i < BOUNDS.scenes; i++) {
    const a = before.scenes[i], b = after.scenes[i];
    if (b.queue.length > BOUNDS.capacity || b.queue.length < 0) return 'BOUNDED_QUEUE';
    if (b.revision < a.revision || b.revision > BOUNDS.revision) return 'MONOTONE_REVISION';
    if (b.generation < a.generation || b.generation > BOUNDS.generation) return 'GENERATION_NO_WRAP';
    if (a.phase !== 'open' && !same(a, b)) return 'TERMINAL_STICKINESS';
    if (b.phase !== 'open' && (b.authorized || b.queue.length)) return 'TERMINAL_REVOCATION';
  }
  if (action.kind === 'drain') {
    if (!action.uiThread && !same(before, after)) return 'UI_THREAD_FENCE';
    if (result.event && !same(result.event, old.queue[0])) return 'FIFO';
    if (result.status === 'DELIVERED') {
      if (old.phase !== 'open' || !action.uiThread || !old.authorized ||
          !result.event || result.event.origin !== action.scene ||
          result.event.generation !== old.generation) return 'STALE_GENERATION_FENCE';
      if (now.revision !== old.revision + 1) return 'COMMIT_ACCOUNTING';
    } else if (now.revision !== old.revision) return 'NO_UNAUTHORIZED_COMMIT';
  }
  if (action.kind === 'press') {
    const valid = old.phase === 'open' && old.authorized &&
      action.tokenScene === action.scene && action.tokenGeneration === old.generation &&
      old.queue.length < BOUNDS.capacity;
    if ((result.status === 'ADMITTED') !== valid) return 'SCENE_OWNERSHIP';
    if (result.status === 'ADMITTED' &&
        !same(now.queue.at(-1), {origin: action.scene, generation: old.generation}))
      return 'ADMITTED_TOKEN_IDENTITY';
    if (result.status !== 'ADMITTED' && !same(now, old)) return 'REJECTED_PRESS_ATOMICITY';
  }
  if (action.kind === 'issue' && result.status === 'ISSUED' &&
      (now.generation !== old.generation + 1 || !now.authorized)) return 'FRESH_ISSUE';
  return null;
}

function check(mutant = '', cap = 120000) {
  const queue = [{state: initialState(), trace: []}];
  const seen = new Set([key(queue[0].state)]);
  const outcomes = new Set();
  const choices = actions();
  let edges = 0;
  for (let i = 0; i < queue.length; i++) {
    const {state, trace} = queue[i];
    for (const action of choices) {
      const result = transition(state, action, mutant);
      edges++;
      outcomes.add(action.kind + ':' + result.status);
      const bad = violation(state, action, result);
      if (bad) return {pass: false, violation: bad, trace: [...trace, action], states: seen.size, edges};
      const serial = key(result.next);
      if (!seen.has(serial)) {
        if (seen.size >= cap) throw new Error('model-state budget exceeded: NOT_PROVED');
        seen.add(serial);
        queue.push({state: result.next, trace: [...trace, action]});
      }
    }
  }
  return {pass: true, states: seen.size, edges, outcomes: [...outcomes].sort()};
}

const safe = check();
assert.equal(safe.pass, true);
assert.ok(safe.states > 100, 'vacuous state graph');
for (const needed of ['press:ADMITTED', 'press:DENIED', 'press:QUOTA',
  'drain:DELIVERED', 'drain:STALE', 'drain:WRONG_THREAD',
  'close:TERMINAL', 'quarantine:TERMINAL', 'issue:ISSUED', 'revoke:REVOKED']) {
  assert.ok(safe.outcomes.includes(needed), 'missing positive/negative witness: ' + needed);
}
const mutants = {};
for (const [name, expected] of Object.entries(failures)) {
  const result = check(name);
  assert.equal(result.pass, false, 'undetected unsafe mutation ' + name);
  assert.equal(result.violation, expected, 'wrong counterexample for ' + name);
  assert.ok(result.trace.length > 0);
  mutants[name] = {violation: result.violation, trace: result.trace};
}
const report = {
  evidence_class: 'MODEL_ONLY',
  source: 'formal/scene_authority.mjs',
  scope: {twoScenes: true, ...BOUNDS},
  checked_states: safe.states,
  checked_edges: safe.edges,
  outcomes: safe.outcomes,
  counterexamples: mutants,
  guest_execution: 'NOT_EXECUTED',
  result: 'BOUNDED_SAFETY_MODEL_PASSED'
};
console.log(JSON.stringify(report));
