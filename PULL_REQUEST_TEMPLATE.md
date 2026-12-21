## What changes

## Evidence

Say what actually ran, at what stage. A stage only counts if it executed at this head.

- [ ] `reference-model`: host-only code
- [ ] `abi-link`: linked against the real native ABI
- [ ] `atto-guest`: a compiler-produced `.atto` guest executed through that ABI
- [ ] `simulator`: ran in the iOS Simulator or an Android emulator
- [ ] `physical-device`: ran on signed hardware

## If this touches a boundary

- [ ] Vendored copies re-synced with `axp vendor sync` and `axp vendor check` passes
- [ ] Smoke traces re-pinned, and every platform's run still passes
- [ ] Negative cases added for any new way to fail
- [ ] No private source copied in from another organization

## Hardening

- [ ] CI is green on this exact head (not just locally)
- [ ] No new Python test/CI scripts (Rust instead)
- [ ] No secrets, signing credentials or private keys in the diff
- [ ] New/changed Actions are pinned to full commit SHAs; workflows declare `permissions:`
