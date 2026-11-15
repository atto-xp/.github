## What changes

## Evidence

Say what actually ran, at what stage. A stage only counts if it executed at this head.

- [ ] `reference-model`: host-only code
- [ ] `abi-link`: linked against the real native ABI
- [ ] `atto-guest`: a compiler-produced `.atto` guest executed through that ABI
- [ ] `simulator`: ran in the iOS Simulator or an Android emulator
- [ ] `physical-device`: ran on signed hardware

## If this touches a boundary

- [ ] Vendored copies re-synced with `axp vendor sync`
- [ ] Smoke traces re-pinned, and every platform's run still passes
- [ ] Negative cases added for any new way to fail
- [ ] No private source copied in from another organization

## Rust test tooling

- [ ] New test/mutation/verification scripts use Rust, not Python (no new `.py` test tools or inline `python3` CI)
- [ ] Any touched legacy Python harness is migrated with equivalent positive and negative tests, or the remaining debt is explicitly tracked
- [ ] Rust harness tests, exact source head, negative mutants, sanitizers and actual executed CI steps are documented (not `steps=null`)
