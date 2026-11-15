# AttoXP testing and automation: Rust, not Python

**Organization development policy (2026-11-15).** For AttoXP repositories, write
new test harnesses, source-mutation tools, repository verification scripts,
fixture generators and CI orchestration in **Rust**, not Python.

- **Do not introduce new** `.py` test scripts, `python3 - <<` heredocs, or Python
  helpers in CI workflows. Replace the Python portions of a workflow with Rust
  when the workflow is updated for functional or security testing.
- Prefer `cargo test --locked` in existing Rust workspaces. For small isolated
  scripts, a dependency-free `rustc --edition=2021` executable with `#[test]`
  regression cases is acceptable. Pin toolchains for reproducible CI where practical.
- Preserve the language/tool actually under test. Native C tests remain native
  C, and `.atto` guest tests must still compile and execute real AttoLang code.
  Rust replaces the **harness and automation**, not the production runtime,
  native ABI, or application code merely because they are written in another language.
- Negative tests must mutate **actual production source**, compile the mutant,
  run it, and prove the *expected named counterexample*. A compiler failure,
  timeout, skipped test, or any arbitrary nonzero exit is **not** a passing
  mutation test.
- Preserve exact Git commit/tree/blob identity checks, sanitizer execution,
  independent human reviews, and private-source transfer approvals. A source-free
  alternate-runner probe is not evidence that private source may be mirrored.
- Existing Python test tooling is **technical debt**, not an exemption for
  adding more. Migrate it by reviewed PRs, keeping equivalent positive and
  negative test coverage. Do not delete or disable historical tests until
  their replacements execute and reproduce their failure witnesses.
- Do not report GitHub Actions jobs with `steps=null` or no completed meaningful
  steps as tested. Local Rust compilation and tests must be reported separately
  from official exact-head CI.

## Pull request evidence

Explain which Rust test tools ran, the exact PR-head SHA, relevant source blob
hashes, test counts, sanitizer modes, and negative controls. If a toolchain or
approved CI runner is missing, clearly label the new tests **NOT_EXECUTED**.
Do not merge draft or unapproved PRs on the strength of a source-only review.

## Scope of this file

This is a **policy note in the private** `atto-xp/.github` **repository**.
GitHub does not automatically apply its community files or templates to all
AttoXP repositories while the repository remains private. Maintainers must
copy/link this policy from individual repositories or formally publish a shared
policy before treating the organization-wide display as enforced.
