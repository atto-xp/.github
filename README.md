# atto-xp/.github

Organization profile and shared templates for AttoXP.

GitHub only applies default community health files and shows the profile from a
**public** `.github` repository. This one is private, so `PULL_REQUEST_TEMPLATE.md`
and `profile/README.md` do nothing until it is made public or the template is copied
into each repository.

## Test tooling policy

**Use Rust, not Python, for new test harnesses, mutation tools and CI scripts.**
Read [RUST_TESTING_POLICY.md](RUST_TESTING_POLICY.md) before changing tests or workflows.
Legacy Python harnesses should be migrated in reviewed PRs, with equivalent positive
and negative evidence; do not silently drop tests. This private organization
repository does **not** automatically enforce policy in sibling repositories.
