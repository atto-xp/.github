# atto-xp/.github

Organization profile and shared templates for AttoXP.

GitHub only applies default community health files and shows the profile from a
**public** `.github` repository. This one is private, so `PULL_REQUEST_TEMPLATE.md`
and `profile/README.md` do nothing until it is made public or the template is copied
into each repository.

## Test tooling: use Rust, not Python

New project-owned CI helpers, source-mirror validators, mutation harnesses and
other test scripts must be written in **Rust**, not Python. See
[the Rust testing policy](docs/RUST_TESTING_POLICY.md) and the Rust guard.
Because this `.github` repository is private, apply the rule separately in
each AttoXP repository until inherited organization templates are available.
