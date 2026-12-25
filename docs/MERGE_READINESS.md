# AttoXP merge evidence (offline checker)

This repository ships a standalone, fail-closed pre-merge check:

```sh
node --test tests/check-merge-readiness.test.mjs
node scripts/check-merge-readiness.mjs /path/to/reviewed-capture.json
```

Input is a **trusted snapshot** assembled from GitHub API responses, not
arbitrary PR-author-controlled files. Do not use it from an untrusted PR
checkout with a privileged token. The JSON fields are:

- `pull_request`: GitHub PR metadata with `state`, `draft`,
  `mergeable`, `head.sha`, and `user.login`.
- `reviews`: the full ordered set of reviews with `user.login`, `state`,
  `commit_id`, and `submitted_at`. A review from the PR author, an
  approval from an earlier head, or a superseded approval does not count.
- `required_jobs`: an administrator-reviewed, nonempty list of unique
  required job **names** (never derived from PR-author data).
- `workflow_runs`: exact PR-head runs with positive `id`, `head_sha`,
  `run_attempt`, `status`, `conclusion`, and complete first-party job `jobs`.
  Each job carries positive `id`, its matching `run_id` and `run_attempt`,
  exact `head_sha`, `name`, `status`, `conclusion`, and dense named executed
  `steps`. Sparse arrays and accessor-backed elements are not evidence.

If a required run has `steps: null` or `steps: []` it is **not executed**,
even if a badge or earlier attempt appears successful. The checker requires
all specified jobs to be completed successfully with recorded successful
steps at the exact PR head, as well as an independent exact-head approval.

This checker does **not** authenticate the snapshot, verify source tree/blobs,
confirm independent GitHub branch protections, or grant permission to merge.
The operator must validate the API response provenance, run attempt, full job
pagination, required contexts, successful mutation witnesses, permission scope,
and target-specific assurance before using a passing result. Never downgrade
a real compiler/device evidence claim to a source-free host check.

Keep this check advisory until Actions admission and organization rulesets
are confirmed by an administrator. See AttoXP issues
[runner admission #4](https://github.com/atto-xp/.github/issues/4)
and [branch protection #2](https://github.com/atto-xp/atto-xp-conformance/issues/2).
