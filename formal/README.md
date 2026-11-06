# AttoXP cross-scene authority: finite-state safety model

This is a **bounded, executable abstract transition system** for the security
contracts shared by the runtime and native platform adapters. It does not import
or execute production C, Swift, Kotlin, native views, or compiler-produced .atto.
Its output is MODEL_ONLY, never platform conformance or a merge approval.

Run: node formal/check_scene_authority.mjs

The checker explores every reachable state in the finite universe of two scenes,
capacity two per queue, generations one and two, and revisions zero through two.
It continues to a fixed point with no arbitrary depth cutoff. It fails if the
explicit 120,000-state budget is exceeded.

## Transition invariants
- SCENE_ISOLATION: an action on one scene cannot change the other.
- SCENE_OWNERSHIP: only authorized same-scene and same-generation tokens can enter.
- UI_THREAD_FENCE: wrong-thread drains cannot change any state.
- STALE_GENERATION_FENCE: queued events cannot commit after rotation or revocation.
- FIFO: draining consumes the oldest queued event.
- BOUNDED_QUEUE: no admission beyond capacity.
- MONOTONE_REVISION: no wraparound and no increment without valid delivery.
- TERMINAL_REVOCATION: close/quarantine clear authority and pending callbacks.
- TERMINAL_STICKINESS: closed/quarantined scenes cannot restart.
- GENERATION_NO_WRAP: generations cannot be reused inside the model bounds.

Nonvacuity assertions require successful deliveries, stale drops, owner denials,
full queues, wrong-thread refusals, revocation, rotation, and both terminal
outcomes. Four deliberate mutations of the **abstract transition** must produce
named counterexamples: foreign-scene admission, wrong-thread drain, stale-event
dispatch and authority retained after close. They are not production-source
mutations.

## Production proof obligations (not yet discharged)
- atto-xp-runtime/native/attoxp_app.c: compare press, drain, close,
  quarantine and token-generation behavior against this model through an
  independent exact-head native refinement harness.
- atto-xp-runtime/native/attoxp_handle_table.c: pinned tickets, nonce history,
  and tombstones have richer behavior than this abstract model.
- atto-xp-ui/lib/scene_transaction.mjs: retain separate source-refinement tests.
- atto-xp-ios and atto-xp-android: actual simulator/emulator proof of UI-thread,
  capability, entitlement and scene-authority checks is still required.
- Compiler-generated .atto binaries need real guest execution and provenance
  across Java, LLVM, .NET NativeAOT, Wasm and Forge before backend parity.

This model assumes atomic operations, a sound lock, and unforgeable nonces; it
does not prove memory safety, actual thread identity, linearizability, fairness,
liveness or cryptographic token secrecy.

## Evidence
CI explicitly checks out the immutable PR source head, checks SHA equality,
prints the Git tree, run ID, attempt and interpreter identity. Before promoting
evidence, verify a nonzero executed-step log for the exact head and attempt;
steps=[] or null indicates runner-admission failure.

This is a private organization .github repository: its files do not
automatically become templates or checks in other repositories. Adopt it
explicitly and preserve independent review.
