# AttoXP testing language policy — Rust, not Python

**Use Rust instead of Python for new repository-owned test scripts, CI helpers,
source-mirror verifiers, mutation/fuzz harnesses, and source/test tooling.**

- Add test logic in .rs files and execute it using cargo test --locked
  (preferred for Cargo projects) or rustc --test (dependency-free tools).
- For Rust crates, require cargo fmt --check, cargo clippy --all-targets
  -- -D warnings, and meaningful negative/mutation tests before merging.
- Do **not** introduce Python (.py, .pyw), pytest, Python unittest,
  Python notebooks (.ipynb), or python/python3 commands in authored tests
  or project CI. A Rust wrapper that launches Python is **not** compliance.
- **Freeze, not purge:** pre-existing Python files are grandfathered only
  when listed, one tracked path per line, in `tools/python_baseline.txt`.
  The guard fails closed on stale baseline entries and on any Python file
  or invocation not in the baseline. Do not add new entries for new files;
  port new tooling to Rust instead.
- Existing Node, C, Swift, Kotlin, and platform-specific tests may remain where
  necessary to exercise a native host, ABI, browser or OS. The specific
  preference here is **Rust instead of Python** for reusable test tooling.
- Third-party SDK/runtime internals are not authored tests. If a toolchain
  unavoidably requires Python, document the precise dependency, scope, risk,
  and fallback in the PR, and obtain explicit reviewer approval. Do not
  silently exempt a project-owned Python harness.
- Keep exact SHA, executed CI steps, sanitizer, and compiler/backend evidence.
  A zero-step GitHub Actions failure is NOT_EXECUTED, never a Rust test pass.
  Source/host reference tests are not proof of compiled .atto guest execution.

## Run the dependency-free Rust guard

    rustc --edition=2021 -D warnings --test tools/testing_language_guard.rs -o /tmp/attoxp_guard_tests
    /tmp/attoxp_guard_tests
    rustc --edition=2021 -D warnings tools/testing_language_guard.rs -o /tmp/attoxp_guard
    /tmp/attoxp_guard --all

The guard audits tracked source files and catches authored Python file types,
Python shebangs, and direct Python commands in project shell/CI scripts. It is
a lightweight policy check, not a complete shell parser or supply-chain
attestation. Reviewers must inspect transitive test execution paths too.

## Scope and rollout

The current atto-xp/.github repository is **private**, so its default
community health files are not inherited by other AttoXP repositories.
Copy/apply this policy and its CI gate explicitly in each target repository,
or publish a carefully reviewed organizational .github repository. Merging a
note here alone does **not** mean the policy is enforced everywhere.

**Migration blocker:** Existing atto-xp/.github draft PR #6 adds
tools/mirror_guard.py and tests/mirror_guard_test.py. Port these to Rust
before promoting that PR; do not merge its Python implementation.
