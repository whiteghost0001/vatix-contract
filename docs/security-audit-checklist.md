# Security Audit Checklist — Mainnet Readiness

**Issue:** [#410](https://github.com/Vatix-Protocol/vatix-contract/issues/410)  
**Status:** In progress  
**Last updated:** 2026-06-27

This checklist must be fully signed off before any contract is deployed to Stellar mainnet.
Each item must be marked ✅ by the responsible party listed in parentheses.

---

## 1. Access Control

- [ ] `initialize` can only be called once; subsequent calls return `AlreadyInitialized` (unit test required)
- [ ] `propose_admin` / `accept_admin` two-step transfer is the only way to change the admin
- [ ] All admin-only entry points (`cancel_market`, `set_treasury_contract`, `set_outcome_token_contract`, `set_resolution_contract`) reject non-admin callers with `NotAdmin`
- [ ] `require_auth` is called on every user-supplied address before any state mutation

## 2. Oracle & Resolution

- [ ] Ed25519 signature verification uses `env.crypto().ed25519_verify` — no custom crypto
- [ ] All-zero oracle pubkey is rejected at market creation (`InvalidSignature`)
- [ ] `resolve_market` checks `MarketStatus::Resolved` guard before applying outcome
- [ ] When a Resolution contract is registered, `resolve_market` requires a finalized (non-challenged) candidate
- [ ] Oracle message construction is deterministic and collision-resistant across market IDs and outcomes

## 3. Arithmetic & Overflow

- [ ] All `i128` arithmetic in fee calculation uses `checked_mul` / `checked_div`
- [ ] `calculate_locked_collateral` cannot overflow for any valid share/price combination
- [ ] `batch_settle_positions` uses `saturating_add` for total payout accumulation
- [ ] No silent truncation when converting between `u32` / `i128` / `u64`

## 4. State Machine Integrity

- [ ] Deposits are rejected for non-`Active` markets
- [ ] Withdrawals are rejected for non-`Active` markets (except `withdraw_canceled_collateral` for `Canceled`)
- [ ] Settlement is rejected unless market is `Resolved`
- [ ] `cancel_market` is rejected for `Resolved` and already-`Canceled` markets
- [ ] `outcome_count` is always 2 and cannot be mutated after creation (enforced in `set_market`)

## 5. Token Transfer Safety

- [ ] All SAC token transfers go through `soroban_sdk::token::Client` — no raw XDR
- [ ] Collateral is transferred to the contract before position state is updated (checks-effects-interactions)
- [ ] Withdrawal transfers collateral out only after balance is decremented in storage
- [ ] Treasury fee transfer cannot leave the user's payout negative

## 6. Storage & Upgrades

- [ ] `STORAGE_VERSION` is checked on every storage read/write; mismatched version returns `UpgradeRequired`
- [ ] No storage key collisions between `Market`, `Position`, `Admin`, `MarketCounter`, `Treasury`, `FeeRateBps`, `OutcomeTokenContract`, `ResolutionContract`
- [ ] Migration procedure documented in `contracts/market/src/storage.rs` is tested with a migration test vector
- [ ] Persistent storage TTL / ledger bump policy is defined and applied to all keys

## 7. Input Validation

- [ ] Market question: 1–499 characters enforced
- [ ] `end_time`: must be in the future and within one year of ledger timestamp
- [ ] Collateral amount: positive and below `i128::MAX / 2`
- [ ] Fee rate: 0–10 000 bps inclusive
- [ ] `market_price` (basis points): 0–10 000 inclusive
- [ ] `market_id` string parsing rejects non-digit characters and overflow

## 8. External Contract Integrations

- [ ] Outcome token contract: mint/burn calls are only made when the address is registered; no panic on missing registration
- [ ] Resolution contract: cross-contract call failure is surfaced as `ResolutionNotFinalized`, not a panic
- [ ] Treasury contract: fee deposit failure does not silently swallow the error

## 9. Test Coverage

- [ ] Every public entry point has at least one positive-path unit test
- [ ] Every `ContractError` variant is exercised by at least one negative-path test
- [ ] Integration tests cover the full lifecycle: initialize → create → deposit → trade → resolve → settle
- [ ] Fuzz / proptest suite covers share math and fee calculation with ≥ 2 000 cases in CI
- [ ] Migration test vectors cover: missing version, stale version, future version, post-migration access

## 10. CI / Build Reproducibility

- [ ] `stellar contract build` is the only WASM build command used (Makefile, CI, deploy scripts)
- [ ] SHA256 hash of each release WASM is uploaded as a GitHub Actions artifact (see issue #409)
- [ ] Clippy passes with `-D warnings` on every PR
- [ ] `cargo fmt --check` passes on every PR
- [ ] WASM artifact path `target/wasm32v1-none/release/<name>.wasm` is verified to exist after build

## 11. Pre-Mainnet External Audit

- [ ] Scope document sent to audit firm covering all four contracts (Market, Treasury, Outcome Token, Resolution)
- [ ] All critical and high findings from audit report are resolved or formally accepted with documented rationale
- [ ] Medium findings triaged; accepted risks documented in `docs/`
- [ ] Audit report published in `docs/` or linked from README before mainnet deploy

---

## Sign-off

| Area | Reviewer | Status | Date |
|---|---|---|---|
| Access Control | — | ⬜ Pending | — |
| Oracle & Resolution | — | ⬜ Pending | — |
| Arithmetic & Overflow | — | ⬜ Pending | — |
| State Machine Integrity | — | ⬜ Pending | — |
| Token Transfer Safety | — | ⬜ Pending | — |
| Storage & Upgrades | — | ⬜ Pending | — |
| Input Validation | — | ⬜ Pending | — |
| External Integrations | — | ⬜ Pending | — |
| Test Coverage | — | ⬜ Pending | — |
| CI / Build Reproducibility | — | ⬜ Pending | — |
| External Audit | — | ⬜ Pending | — |
