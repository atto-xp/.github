# Security policy — AttoXP

## Supported versions

Only `main` of each repository is supported. There are no releases or
long-term branches yet; do not deploy from feature branches.

## Reporting a vulnerability

Report privately to the repository owners (the1mills / ORESoftware) via a
private GitHub Security Advisory on the affected repository, or by direct
message. Do not open a public issue for unpatched vulnerabilities.

Please include: affected repo + commit, a minimal reproducer (preferably a
`.atto` guest or a wire batch), and the evidence stage reached
(`reference-model` / `abi-link` / `atto-guest` / `simulator` /
`physical-device`).

## Security model (summary)

- Guests are first-party, build-time bundled code. AttoXP is **not** a
  tenant-isolation model and must not run untrusted guests in-process.
- The guest ABI is scalar-only (`i64` in/out); the host validates whole
  wire batches before any widget changes and quarantines on failure.
- Known uncontained guest failures: arithmetic-overflow traps abort the
  process; infinite loops hang the UI thread. See
  [atto-xp-docs STATUS](https://github.com/atto-xp/atto-xp-docs/blob/main/docs/STATUS.md).
- Vendored code is pinned by `SHA256SUMS` + `vendor.lock`; integrity checks
  do not prove currency — run `axp vendor sync` / `axp vendor check` and
  review the diff.

## Hardening expectations for contributors

- No new Python test/CI scripts (Rust instead; see org policy).
- Actions pinned to full commit SHAs; workflows declare least-privilege
  `permissions:`.
- No secrets in the repo; signing credentials stay in CI secrets only.
