import test from 'node:test';
import assert from 'node:assert/strict';
import { assess_merge_readiness } from '../scripts/check-merge-readiness.mjs';
const SHA = '0123456789abcdef0123456789abcdef01234567';
const OTHER = 'fedcba9876543210fedcba9876543210fedcba98';
function evidence() {
  return {
    pull_request: { state: 'open', draft: false, mergeable: true,
      head: { sha: SHA }, user: { login: 'author' } },
    reviews: [{ user: { login: 'other' }, state: 'APPROVED', commit_id: SHA,
      submitted_at: '2026-11-15T22:00:00Z' }],
    required_jobs: ['native-source'],
    workflow_runs: [{ id: 101, head_sha: SHA, run_attempt: 1, status: 'completed', conclusion: 'success',
      jobs: [{ id: 202, run_id: 101, run_attempt: 1, head_sha: SHA,
        name: 'native-source', status: 'completed', conclusion: 'success',
        steps: [{ name: 'checkout', status: 'completed', conclusion: 'success' }] }] }]
  };
}
function denied(input, text) {
  const result = assess_merge_readiness(input);
  assert.equal(result.ready, false);
  assert.ok(result.reasons.some(reason => reason.includes(text)), result.reasons.join('; '));
}
test('exact-head independent review and executed steps admit', () => {
  assert.deepEqual(assess_merge_readiness(evidence()), { ready: true, reasons: [] });
});
test('draft, unknown mergeability, and closed PR are denied', () => {
  for (const [change, message] of [[{ draft: true }, 'PR must'],
    [{ mergeable: null }, 'Mergeability'], [{ state: 'closed' }, 'PR must']]) {
    const e = evidence(); Object.assign(e.pull_request, change);
    denied(e, message);
  }
});
test('author review cannot substitute for independent review', () => {
  const e = evidence(); e.reviews[0].user.login = 'author';
  denied(e, 'independent approval');
});
test('approval from older commit cannot certify new head', () => {
  const e = evidence(); e.reviews[0].commit_id = OTHER;
  denied(e, 'independent approval');
});
test('newer change request invalidates older approval', () => {
  const e = evidence();
  e.reviews.push({ user: { login: 'other' }, state: 'CHANGES_REQUESTED', commit_id: SHA,
    submitted_at: '2026-11-15T23:00:00Z' });
  denied(e, 'changes-requested');
});
test('zero-step and absent-step runner jobs do not count as execution', () => {
  for (const steps of [null, [], undefined]) {
    const e = evidence(); e.workflow_runs[0].jobs[0].steps = steps;
    denied(e, 'No executed successful');
  }
});
test('wrong run head, missing run attempt, failing step and absent job deny', () => {
  for (const change of [
    e => { e.workflow_runs[0].head_sha = OTHER; },
    e => { e.workflow_runs[0].run_attempt = null; },
    e => { e.workflow_runs[0].jobs[0].steps[0].conclusion = 'failure'; },
    e => { e.workflow_runs[0].jobs = []; }
  ]) { const e = evidence(); change(e); denied(e, 'No executed successful'); }
});
test('missing or duplicate required jobs fail closed', () => {
  for (const jobs of [[], ['native-source', 'native-source'], null]) {
    const e = evidence(); e.required_jobs = jobs;
    denied(e, 'Required job names');
  }
});
test('invalid evidence objects fail closed', () => {
  denied(null, 'Invalid');
  denied([], 'Invalid');
});

test('sparse or accessor-backed evidence steps do not count as executed', () => {
  const sparse = evidence(); sparse.workflow_runs[0].jobs[0].steps = new Array(1);
  denied(sparse, 'No executed successful');
  const getter = evidence(); let called = 0;
  Object.defineProperty(getter.workflow_runs[0].jobs[0].steps, 0, {
    enumerable: true, get() { called++; return { name: 'checkout', status: 'completed', conclusion: 'success' }; }
  });
  denied(getter, 'No executed successful');
  assert.equal(called, 0);
});
test('missing or blank job step names are not evidence of execution', () => {
  for (const name of [undefined, '', '  ']) {
    const e = evidence(); e.workflow_runs[0].jobs[0].steps[0].name = name;
    denied(e, 'No executed successful');
  }
});
test('sparse list of required jobs fails closed', () => {
  const e = evidence(); e.required_jobs = new Array(1);
  denied(e, 'Required job names');
});

test('job must belong to exact run, attempt and PR head', () => {
  for (const change of [
    e => { e.workflow_runs[0].id = 0; },
    e => { e.workflow_runs[0].jobs[0].id = null; },
    e => { e.workflow_runs[0].jobs[0].run_id = 999; },
    e => { e.workflow_runs[0].jobs[0].run_attempt = 2; },
    e => { e.workflow_runs[0].jobs[0].head_sha = OTHER; },
  ]) { const e = evidence(); change(e); denied(e, 'No executed successful'); }
});
