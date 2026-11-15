#!/usr/bin/env node
/* Offline, fail-closed PR evidence gate. The JSON is a trusted capture of GitHub
 * API responses; this checker does not fetch data or grant merge permissions. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

function denseArray(array) {
  if (!Array.isArray(array) || array.length === 0) return false;
  const descriptors = Object.getOwnPropertyDescriptors(array);
  if (Object.keys(descriptors).length !== array.length + 1) return false;
  for (let i = 0; i < array.length; i++) {
    if (!descriptors[i] || !Object.hasOwn(descriptors[i], 'value')) return false;
  }
  return true;
}

export function assess_merge_readiness(input) {
  const reasons = [];
  const reject = (reason) => reasons.push(reason);
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ready: false, reasons: ['Invalid evidence object'] };
  }
  const pr = input.pull_request;
  const sha = pr?.head?.sha;
  if (pr?.state !== 'open' || pr?.draft !== false) reject('PR must be open and non-draft');
  if (pr?.mergeable !== true) reject('Mergeability not confirmed');
  if (typeof sha !== 'string' || !/^[a-f0-9]{40}$/.test(sha)) reject('Missing exact PR head SHA');
  const author = pr?.user?.login?.toLowerCase();
  if (!author) reject('Missing PR author');

  const reviews = Array.isArray(input.reviews) ? input.reviews : [];
  const latest = new Map();
  for (const review of reviews) {
    const reviewer = review?.user?.login?.toLowerCase();
    if (!reviewer) continue;
    /* GitHub REST review collections are in submission order. Compare times as
     * well to handle captures exported in reverse order. */
    const time = Date.parse(review.submitted_at ?? '') || 0;
    const old = latest.get(reviewer);
    if (!old || time >= old.time) latest.set(reviewer, { review, time });
  }
  if ([...latest.values()].some(({ review }) => review.state === 'CHANGES_REQUESTED')) {
    reject('Outstanding changes-requested review');
  }
  const approvals = [...latest.entries()].filter(([reviewer, { review }]) =>
    reviewer !== author && review.state === 'APPROVED' && review.commit_id === sha);
  if (approvals.length === 0) reject('No independent approval on exact PR head');

  const required = input.required_jobs;
  if (!denseArray(required) ||
      required.some(name => typeof name !== 'string' || name.length === 0) ||
      new Set(required).size !== required.length) {
    reject('Required job names are missing or invalid');
  } else {
    const runs = Array.isArray(input.workflow_runs) ? input.workflow_runs : [];
    for (const name of required) {
      const passing = runs.some(run =>
        run?.head_sha === sha && Number.isSafeInteger(run.id) && run.id > 0 &&
        Number.isInteger(run.run_attempt) && run.run_attempt > 0 &&
        run.status === 'completed' && run.conclusion === 'success' &&
        Array.isArray(run.jobs) && run.jobs.some(job =>
          job?.name === name && Number.isSafeInteger(job.id) && job.id > 0 &&
          job.run_id === run.id && job.run_attempt === run.run_attempt &&
          job.head_sha === sha && job.status === 'completed' && job.conclusion === 'success' &&
          denseArray(job.steps) &&
          job.steps.every(step => typeof step?.name === 'string' &&
            step.name.trim().length > 0 && step.status === 'completed' &&
            step.conclusion === 'success')));
      if (!passing) reject(`No executed successful exact-head job: ${name}`);
    }
  }
  return { ready: reasons.length === 0, reasons };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) {
    console.error('Usage: node scripts/check-merge-readiness.mjs evidence.json');
    process.exitCode = 2;
  } else {
    try {
      const output = assess_merge_readiness(JSON.parse(readFileSync(process.argv[2], 'utf8')));
      console.log(JSON.stringify(output, null, 2));
      if (!output.ready) process.exitCode = 1;
    } catch (err) {
      console.error(`Invalid evidence: ${err.message}`);
      process.exitCode = 2;
    }
  }
}
