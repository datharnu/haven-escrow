<p align="center">
  <img src="docs/logo.svg" width="72" alt="Haven Escrow logo" />
</p>
<h1 align="center">Haven Escrow</h1>
<p align="center"><strong>Pay a freelancer in milestones without a stolen key being able to redirect the money.</strong></p>
<p align="center">
  <a href="https://build.qorechain.io/p/haven-escrow"><img src="https://build.qorechain.io/badge/haven-escrow.svg" alt="Built on QoreChain" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-Apache--2.0-blue" alt="Licence: Apache-2.0" /></a>
  <a href="https://github.com/datharnu/haven-escrow/actions/workflows/test.yml"><img src="https://github.com/datharnu/haven-escrow/actions/workflows/test.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/network-qorechain--diana%20testnet-8fa4ff" alt="Network: qorechain-diana testnet" />
</p>
<p align="center"><a href="https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view">Demo video (2:37)</a> · <a href="https://havenesc.vercel.app">Live demo</a> · <a href="https://havenesc.vercel.app/attack">Try to break it</a> · <a href="https://havenesc.vercel.app/record">Verify all (no wallet)</a> · <a href="https://havenesc.vercel.app/practice">Practice desk</a> · <a href="#check-it-in-2-minutes">Check it in 2 minutes</a> · <a href="#proof-table">Proof table</a> · <a href="docs/EVIDENCE.md">Full evidence</a></p>

<p align="center">
  <a href="https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view"><img src="docs/video-cover.jpg" width="880" alt="Watch the Haven Escrow demo" /></a>
  <br />
  <sub><a href="https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view">▶ Watch demo (2:37)</a></sub>
</p>

**The client's own signature settles the dispute.** In `HavenEscrowV2`, if the client's device signs an ML-DSA-87 Courier delivery receipt for the freelancer's file and the client then disputes and goes silent, the silent arbiter panel pays the freelancer in full. On QoreChain Diana testnet (Scene 6, Escrow D), `resolveTimeout(0)` paid the freelancer **100% (0.100000 fUSD) and the client 0** ([`0xd9c87de7…`](#proof-table)); receipts signed by another key or over another hash were refused.

For freelancers in Nigeria and across Africa paid by clients abroad, where a platform can hold a payout, a card payment can be charged back after delivery, an account can be frozen, and a cross-border transfer can take days. Each milestone sits in a contract with no owner, admin, or upgrade key:

- **No function takes a recipient.** Every payout goes to the `client` or `freelancer` fixed at creation; a signature chooses only *whether* and *how much*.
- **`msg.sender` has no authority.** Payouts need a fresh ML-DSA-87 signature checked by QoreChain's `pqcVerify` precompile, or a timeout both parties accepted at creation; a relayer can submit a signed call but not change it.
- **A stolen classical key moves nothing.** The client's own secp256k1 key tried five ways to take a funded milestone: **0.000000 fUSD moved**.
- **Disputes need 2 of 3 arbiters.** One arbiter alone was refused (`TooFew`); two signing ML-DSA-87 paid a 70/30 split.
- **The deliverable is sealed.** The file key is sealed to the client with ML-KEM-1024 and Shamir-split 2-of-3 across the arbiters; only a hash is on chain.

**Biggest risk:** two colluding arbiters can sign any split and combine their Shamir shares to open the deliverable. The PQC precompiles live on Diana testnet only, not mainnet.

---

<a id="judge-it-in-5-minutes"></a>

## Check it in 2 minutes

> 1. **Verify the signatures (no wallet).** Open [havenesc.vercel.app/record](https://havenesc.vercel.app/record) and click **Verify all**: every recorded ML-DSA-87 signature is re-verified in your browser against Diana and each payout is matched to `client()` / `freelancer()`.
> 2. **Try to break it (no wallet).** Open [havenesc.vercel.app/attack](https://havenesc.vercel.app/attack) and click **Run all attacks**: accepted testnet calls are replayed with one thing changed per row (flipped signature byte, forged `release(uint256,address)`, replay, another key's receipt, early timeout). On 28 November 2026 all 13 rows gave the expected outcome.
> 3. **Re-check from a clone (no keys).** `git clone --recurse-submodules https://github.com/datharnu/haven-escrow && cd haven-escrow && npm ci`, then `npm run evidence` (**134 passed, 0 failed**, 1 December 2026; about 3–4 minutes) and `npm run audit:check`; then open any row of the [Proof table](#proof-table).
>
> Full five-step path, with what each step cannot show: [`docs/EVIDENCE.md`](docs/EVIDENCE.md#full-judging-path).

**Shared deployer.** One account, `spike` (`qor143f0ghn8slqguwez73087dvq8lqnuuukqdu9fl`), deploys and relays for all four Haven entries (Courier, Haven Escrow, Haven Ledger, Steward), so a project-page badge earned by its transactions does not by itself mean this project uses that feature; [`docs/kits.md`](docs/kits.md) lists what this project uses.

**QCAI audit.** Both stages run for V1 `HavenEscrow` (35/100, 35/100) and for `HavenEscrowV2` (Stage 1 35/100 on 24 November; Stage 2 **78/100** on 28 November 2026, same source); every finding is answered in [`docs/AUDIT.md`](docs/AUDIT.md).

---

## Proof table

The on-chain artefacts behind the results above, on QoreChain Diana testnet (`qorechain-diana`, EVM chain ID `9800`). Every other hash is in [`docs/EVIDENCE.md`](docs/EVIDENCE.md); all addresses are in [Testnet addresses](#evidence-testnet-addresses).

**How to open these.** The explorer opens on mainnet: if a link says "Transaction not found", press **Testnet** once. **JSON** links read the same record from the Diana REST API with no switch. An EVM (`0x…`) transaction's **explorer** link opens its Cosmos carrier transaction (a different hash). A reverted call still shows "success" on the explorer because its fee was paid; the refusal is `"ethereumTxFailed": "execution reverted"` in the JSON and receipt status `0x0` in `npm run evidence` and on [/record](https://havenesc.vercel.app/record).

| What it proves | Full hash or address | Open |
| --- | --- | --- |
| `EscrowFactory` (V1) deployed; it creates every V1 escrow (A, B, C) | address `0xf30bfc219987E60e849D5cF9e7351b7380eEc09B`<br>deploy `0x3a8fed59201dac842c9c05cae11d72d59d27c8da108964f5206f58b975cac309` | address [explorer](https://explore.qore.network/address/0xf30bfc219987E60e849D5cF9e7351b7380eEc09B) · [JSON](https://api-testnet.qore.host/cosmos/evm/vm/v1/account/0xf30bfc219987E60e849D5cF9e7351b7380eEc09B)<br>deploy [explorer](https://explore.qore.network/tx/CDABE2217469775BE57FBCC4B4EA9FA8C6DE32FFA93F380B74AC9B32D5CAD55E) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270x3a8fed59201dac842c9c05cae11d72d59d27c8da108964f5206f58b975cac309%27) |
| **Success.** Client's ML-DSA-87 `release(0)` paid 1.000000 fUSD to the freelancer named at creation (Escrow A) | `0x2ef9eac1ad5f785e5ac8f984445b8a19977a01e6482ee1032d176cd4bbf1898a` | [explorer](https://explore.qore.network/tx/37217442DF9143D13557D2EFCB392E912181477DB6948B0816640B82AA2DC59F) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270x2ef9eac1ad5f785e5ac8f984445b8a19977a01e6482ee1032d176cd4bbf1898a%27) |
| **Refused.** Client's classical key, junk signature inside an open window: `release(1)` reverted `SignatureInvalid`, 0 fUSD moved | `0x23d8d74315ded0ce5aa1cd19c820ffecfaa164bf1bd3ca32f08b2be81699fd9b` | [explorer](https://explore.qore.network/tx/19E254720C4D3CB87416CDE43AF2ACD8D7DEADB89A402C2EA6E1B5FAF8F42B40) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270x23d8d74315ded0ce5aa1cd19c820ffecfaa164bf1bd3ca32f08b2be81699fd9b%27) |
| **Refused.** Classical key replays the milestone-0 ML-DSA-87 signature: reverted `SignatureInvalid`, 0 fUSD moved | `0xed3dcf05267a9ecddb4316fb615c5509e3f3e5df879f00d9e3320be389fd75d9` | [explorer](https://explore.qore.network/tx/DCE46A0543DA9E884156C4B577118E6481A2904F4FB032A55549B0CC152DC675) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270xed3dcf05267a9ecddb4316fb615c5509e3f3e5df879f00d9e3320be389fd75d9%27) |
| **Refused.** Classical key `cancel(1)` with junk signatures: reverted `WrongStatus`, 0 fUSD moved | `0x17fc1668ac8125d0cf5e05fee09875d4fc4578de656baba7ca3673cea86f3b8b` | [explorer](https://explore.qore.network/tx/7D473A2FC9708310266E872663E70383C2BDF885E867C65E707AC51BD499FB83) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270x17fc1668ac8125d0cf5e05fee09875d4fc4578de656baba7ca3673cea86f3b8b%27) |
| **Refused.** One arbiter alone calls `resolve`: reverted `TooFew` | `0x4c3a8a79bb9bc95b0f29a7c2401917f160200f01df994478f36fb384785f5c42` | [explorer](https://explore.qore.network/tx/393E327B6755C6E1C4296E05C7E011B5544047DCFA3035692CF4454E5E7ABC95) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270x4c3a8a79bb9bc95b0f29a7c2401917f160200f01df994478f36fb384785f5c42%27) |
| **Success.** Two of three arbiters' ML-DSA-87 signatures settle a 70/30 split: freelancer +0.700000, client +0.300000 fUSD | `0xd1fd4cac9a1565ee665df65d9d5f239e98ec72ec8fc9d25df7ce8099f079a448` | [explorer](https://explore.qore.network/tx/C5CA73EBE879184B635ECA9A3B553BEBA13B72978AE7A5CC09A25FA36C5E2323) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270xd1fd4cac9a1565ee665df65d9d5f239e98ec72ec8fc9d25df7ce8099f079a448%27) |
| `EscrowFactoryV2` deployed, pinned to Courier's `DeliveryReceipts` (code hash `0xcedfc1642c2ec50dc06b3b67975ebfbb6938204aa8a8774dba19769e9114391f`) | address `0x9b6b91f20C6Fbb198d2c84000a7d5854c1F72856`<br>deploy `0x9209bcc2753154e902189df664f0173f40ce212c609202a92879ddc318242647` | address [explorer](https://explore.qore.network/address/0x9b6b91f20C6Fbb198d2c84000a7d5854c1F72856) · [JSON](https://api-testnet.qore.host/cosmos/evm/vm/v1/account/0x9b6b91f20C6Fbb198d2c84000a7d5854c1F72856)<br>deploy [explorer](https://explore.qore.network/tx/D2D4419DF9378AC3218170CA715901488A501E7374858E0D67846B761E6C50E1) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270x9209bcc2753154e902189df664f0173f40ce212c609202a92879ddc318242647%27) |
| Escrow D (`HavenEscrowV2`, 180-second arbiter timeout) created by the client | address `0x5f355a9fefc20D13FA99588a70Aa0de635C669da`<br>create `0x8d58f70225cae7881539290e2d9fb7472e3b54ba58787023d410037f82a5da86` | address [explorer](https://explore.qore.network/address/0x5f355a9fefc20D13FA99588a70Aa0de635C669da) · [JSON](https://api-testnet.qore.host/cosmos/evm/vm/v1/account/0x5f355a9fefc20D13FA99588a70Aa0de635C669da)<br>create [explorer](https://explore.qore.network/tx/899BCA12D9994190F81140D9E98EFA80C34FAE60773E9B815377B763C9D62450) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270x8d58f70225cae7881539290e2d9fb7472e3b54ba58787023d410037f82a5da86%27) |
| **Refused.** Receipt naming the client but signed by Courier's Carol: `DeliveryReceipts` reverted `SignatureInvalid` | `0xf5339018b71e1fb29d60d660fc47dea32eed5d90d81dd570031055342cb97962` | [explorer](https://explore.qore.network/tx/F2B5E6AB7002DE5A2F11975FD421D1BC60A90D551B63D3DF5D97E7C61CDA0D41) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270xf5339018b71e1fb29d60d660fc47dea32eed5d90d81dd570031055342cb97962%27) |
| **Success (Scene 6).** Client receipted the file, disputed, went silent; `resolveTimeout(0)` paid the freelancer +0.100000 fUSD, client 0 | `0xd9c87de7ebc5c70a6b9d298b0f4b889d63f4b292182fc001963803fec5074d93` | [explorer](https://explore.qore.network/tx/46FE8989826CF7119541686EEF622AEBCF247CAC2086C25E286130EDC50AA9AB) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270xd9c87de7ebc5c70a6b9d298b0f4b889d63f4b292182fc001963803fec5074d93%27) |
| Courier's `DeliveryReceipts`, which `HavenEscrowV2` reads (stores a receipt only after `pqcVerify`) | `0x06b52afc4a151b0efa260e2adcdf2d477632cb56` | [explorer](https://explore.qore.network/address/0x06b52afc4a151b0efa260e2adcdf2d477632cb56) · [JSON](https://api-testnet.qore.host/cosmos/evm/vm/v1/account/0x06b52afc4a151b0efa260e2adcdf2d477632cb56) |

The other two classical-key attempts in Scene 2 (a `release(1)` with no open EVM window, and a classical `MsgOpenEVMWindow`) were refused by the node before broadcast, so they have no hash; [/record](https://havenesc.vercel.app/record) shows them. The four QCAI reports are in [`docs/audit/`](docs/audit/).

---

## Contents

1. [How it works](#how-it-works)
2. [Hardest technical decision](#hardest-technical-decision)
3. [Rubric and track mapping](#rubric-and-track-mapping)
4. [Where the PQC checks are](#where-the-pqc-checks-are-for-jurors)
5. [What works today](#what-works-today)
6. [Known limits](#known-limits)
7. [Run locally](#run-locally)
8. [Repository map](#repository-map)
9. [Testnet addresses](#evidence-testnet-addresses)
10. [Credits](#credits)
11. [AI disclosure](#ai-disclosure)
12. [Built during the hackathon](#built-during-the-hackathon)
13. Full evidence (every hash, spike results, QCAI finding tables, Foundry test lists, design decisions, costs): [`docs/EVIDENCE.md`](docs/EVIDENCE.md)

---

## How it works

An escrow fixes five registered ML-DSA-87 identities at creation: one client, one freelancer, and three arbiters. Every payout function (`release`, `autoRelease`, `refund`, `resolve`, `resolveTimeout`, `cancel`, `sweep`) pays only the immutable `client` or `freelancer`.

```mermaid
flowchart LR
    U[Unfunded] --> F[Funded]
    F -->|deliver + ML-DSA-87| D[Delivered]
    F -->|deadline passed| RF[Refunded]
    U -->|both sign cancel| C[Cancelled]
    F -->|both sign cancel| C
    D -->|release + ML-DSA-87| RL[Released]
    D -->|reviewPeriod passed| RL
    D -->|dispute + ML-DSA-87| DS[Disputed]
    DS -->|2-of-3 arbiters ML-DSA-87| RS[Resolved]
    DS -->|arbiterTimeout passed| RS
```

- **Sender is not the signer.** `msg.sender` is ignored on `deliver`, `release`, `dispute`, `cancel`, and `resolve`; a relayer can pay gas but cannot change the milestone, amount, split, or recipient.
- **Post-quantum checks on chain.** The constructor calls `pqcKeyStatus` (`0x…0a02`) for all five parties and reverts on a missing key, wrong algorithm, or no proof of possession. Every signed action calls `pqcVerify` (`0x…0a01`) over the chain ID, escrow, signer, action, per-party nonce, deadline, and arguments.
- **Timeouts are agreed terms.** `autoRelease` pays the freelancer after `deliveredAt + reviewPeriod`; `resolveTimeout` applies `defaultSplitBps` (5000 in the demo) if the arbiters stay silent past `disputedAt + arbiterTimeout`.
- **Deliverables stay off chain.** AES-256-GCM file, key sealed to the client's ML-KEM-1024 key with QoreSeal and Shamir-split 2-of-3 across the arbiters; only the commitment hash is on chain.

### Delivery receipt gate (`HavenEscrowV2`)

`HavenEscrowV2` is `HavenEscrow` plus one term fixed at creation, `receivedSplitBps` (10000 in the demo), created by `EscrowFactoryV2`; V1 sources are untouched, so every V1 hash stays valid.

- **`acknowledge(m, conversationId, counter, parts)`** can be called by anyone while the milestone is `Delivered` or `Disputed`. It records `receivedAt` only if `parts` hash to this escrow's and milestone's stored commitment and Courier's `DeliveryReceipts` (`0x06b52afc…cb56`, pinned by the factory) holds a receipt over that commitment under the stored client, which it stores only after `pqcVerify` accepts the client's registered ML-DSA-87 key. Otherwise it reverts `CommitmentMismatch` or `NoReceipt`.
- **`resolveTimeout`** then pays `receivedSplitBps` instead of `defaultSplitBps`. Two arbiters can still sign any split with `resolve`.
- The receipt proves the client's device signed for the sealed file, not that the work is good. Full mechanics, ordering rules and limits: [`docs/EVIDENCE.md`](docs/EVIDENCE.md#delivery-receipt-gate-what-it-proves-and-what-it-does-not); every attack and where it stops: [`docs/EVIDENCE.md`](docs/EVIDENCE.md#where-each-attack-or-failure-stops).

---

## Hardest technical decision

**Keeping the contract minimal and refusing to chase a broken automated audit score.**

The Build Before Q-Day Post-Quantum dApp track requires a two-stage QCAI dashboard audit. Both runs against `src/HavenEscrow.sol` scored **35/100**, and all 12 findings are false positives: 8 name functions that exist nowhere in `src/` (`withdraw`, `setFee`, `calculateFee`, `deposit`, `getBalances`), and 4 name categories (admin, balance-update, transfer, batch functions) whose issue the code does not have. Adding a `withdraw(address)` or admin setter to satisfy the scanner would have broken Haven Escrow's core invariant ("no function takes a recipient"). We left the contract unchanged, mapped every finding to code and tests in [`docs/AUDIT.md`](docs/AUDIT.md) (re-checked by `npm run audit:check`), and kept status-before-signature checks even though `cancel` on a `Delivered` milestone returns `WrongStatus` instead of `SignatureInvalid`.

---

## Rubric and track mapping

### Judging rubric (official weights)

| Criterion ([builder FAQ](https://build.qorechain.io/faq)) | Where to check it | Honest limit |
| --- | --- | --- |
| **Works as described (25%)** | [Check it in 2 minutes](#check-it-in-2-minutes): `/record` **Verify all**, `/attack`, `npm run evidence` (134 passed); [/practice](https://havenesc.vercel.app/practice) runs a live 0.1 fUSD escrow; tests and CI under [What works today](#what-works-today). | Testnet only; fUSD has no value; `/practice` needs faucet funds. |
| **QoreChain tech (25%)** | `pqcVerify` / `pqcKeyStatus` ([call sites](#where-the-pqc-checks-are-for-jurors)); scoped EVM windows opened by hybrid ML-DSA-87 transactions (classical-only open refused, `code 20`); PQ key registry; QoreSeal ML-KEM-1024; `MsgConvertCoin`; Courier's `DeliveryReceipts` read on chain; QoreX adapter, `@qorechain/mcp`, QoreScan. | Precompiles are Diana-only. No AMM pool or smart account, whatever the shared deployer's badges show. |
| **PQ correctness (20%)** | Every payout needs the named party's fresh ML-DSA-87 signature or 2 of 3 arbiters; keys checked at creation; no recipient argument; classical key moved 0.000000 fUSD; replay reverted. [`docs/AUDIT.md`](docs/AUDIT.md), [`THREAT_MODEL.md`](THREAT_MODEL.md), `npm run cbom:check`. | Foundry uses mock signatures (no precompiles); real ML-DSA-87 proven on testnet. No external audit. |
| **Originality (15%)** | The client's own delivery receipt decides a silent dispute (Escrow D: freelancer `+100,000`, client `0`); sealed, Shamir-split deliverable. | Only Escrow D ran with V2. The two-name rule comes from the author's earlier Meter ([Credits](#credits)). |
| **Clarity (15%)** | [Demo video (2:37)](https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view); `/record` plain verdicts; [`docs/EVIDENCE.md`](docs/EVIDENCE.md); [Known limits](#known-limits). | Synthetic narration plus a labelled live `/record` recording. |

### Track requirements

**Build Before Q-Day**, **Post-Quantum dApp** ("Build an EVM dApp whose sensitive actions receive post-quantum protection"). Deadline **2 December 2026, 23:59 UTC**.

| Requirement | Evidence | Limit |
| --- | --- | --- |
| **Scoped EVM window** | Every create, fund, deliver, release, dispute, resolve and the classical rehearsal ran in a window scoped to its contract (`[factory]` for create). | Factory deploys need an unscoped window. |
| **`pqcVerify`** | `PqAuth.authorize` (`deliver`, `release`, `dispute`, `cancel`) and `PqQuorum` (`resolve`) call `pqcVerify`; the constructor calls `pqcKeyStatus`. | Calls live in vendored `haven-pq-kit` v0.1.0. |
| **Two-stage QCAI audit** | V1: `docs/audit/stage-1-2026-11-21.pdf`, `stage-2-2026-11-21.pdf` (35, 35). V2: `v2-stage-1-2026-11-24.pdf` (35), `v2-stage-2-2026-11-28.pdf` (78). All 24 findings answered in [`docs/AUDIT.md`](docs/AUDIT.md); `npm run audit:check` re-checks the 18 from V1 and V2 Stage 1. | The 35/100 reports cite functions not in the code; V2 Stage 2's 6 findings name real functions and need no change. Quantum readiness "Not scored" on this setting. |
| **Foundry tests** | 111 Foundry tests counting each invariant (64 V1, 47 V2; unit, fuzz, invariant, hostile-token, vectors); `forge test` prints 100. [Lists](docs/EVIDENCE.md#evidence-foundry-tests-fuzzing-and-invariants). | Mock signatures in Foundry. |
| **Public repo, MIT/Apache-2.0** | `github.com/datharnu/haven-escrow`, Apache-2.0. | — |
| **README + testnet addresses** | [Testnet addresses](#evidence-testnet-addresses), [Proof table](#proof-table); all hashes in [`docs/EVIDENCE.md`](docs/EVIDENCE.md). | Testnet only. |
| **Video ≤ 3 minutes** | [Demo video](https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view) (2:37). | Synthetic narration (ElevenLabs). |
| **Built during the event, credits** | First commit `6343063`, 20 November 2026 ([Built during the hackathon](#built-during-the-hackathon), [`AI_USAGE.md`](AI_USAGE.md)); [Credits](#credits). | Design shape shared with the author's earlier Meter. |

### Where the PQC checks are (for jurors)

The two Solidity PQC items (`pqcVerify`, `pqcKeyStatus`) are checked by hand, so here is every call site.

| Contract | What the ML-DSA-87 check protects | Call site |
| --- | --- | --- |
| `HavenEscrow` (V1) | Key status of all five parties at creation | [`src/HavenEscrow.sol` L136–138](src/HavenEscrow.sol#L136-L138) → `PqAuth.init` / `PqQuorum.init` |
| `HavenEscrow` (V1) | `deliver`, `release`, `dispute`, `cancel` need the named party's fresh signature | [L163](src/HavenEscrow.sol#L163), [L174](src/HavenEscrow.sol#L174), [L207](src/HavenEscrow.sol#L207), [L241–242](src/HavenEscrow.sol#L241-L242) → `PqAuth.authorize` |
| `HavenEscrow` (V1) | `resolve` needs 2 of 3 arbiters | [L223](src/HavenEscrow.sol#L223) → `PqQuorum.authorizeQuorum` |
| `HavenEscrowV2` | Same checks at creation and on every sensitive action | [`src/HavenEscrowV2.sol` L157–159](src/HavenEscrowV2.sol#L157-L159), [L184](src/HavenEscrowV2.sol#L184), [L218](src/HavenEscrowV2.sol#L218), [L251](src/HavenEscrowV2.sol#L251), [L267](src/HavenEscrowV2.sol#L267) |

All ML-DSA-87 checks go through the vendored kit `haven-pq-kit` (git submodule `lib/haven-pq-kit`, pinned at `9fe7ac2`; GitHub shows submodules only as a link, so the lines are linked here):

- Precompile addresses: [`PqAuth.sol` L8–9](https://github.com/datharnu/haven-pq-kit/blob/9fe7ac289f512e39bce6a2d5e31baeb98195519c/src/PqAuth.sol#L8-L9) — `pqcVerify` `0x…0a01`, `pqcKeyStatus` `0x…0a02`.
- `pqcVerify` call: [`PqAuth.verify`, L75–84](https://github.com/datharnu/haven-pq-kit/blob/9fe7ac289f512e39bce6a2d5e31baeb98195519c/src/PqAuth.sol#L75-L84); `pqcKeyStatus` call: [`PqAuth._status`, L95–105](https://github.com/datharnu/haven-pq-kit/blob/9fe7ac289f512e39bce6a2d5e31baeb98195519c/src/PqAuth.sol#L95-L105), used by [`_loadKey`, L86](https://github.com/datharnu/haven-pq-kit/blob/9fe7ac289f512e39bce6a2d5e31baeb98195519c/src/PqAuth.sol#L86) (registered, ML-DSA-87, possession proven, 2,592-byte key; fails closed).
- Single-signer authorization (nonce, deadline, domain-separated message): [`PqAuth.authorize`, L45](https://github.com/datharnu/haven-pq-kit/blob/9fe7ac289f512e39bce6a2d5e31baeb98195519c/src/PqAuth.sol#L45).
- 2-of-3 quorum: [`PqQuorum.authorizeQuorum`, L44](https://github.com/datharnu/haven-pq-kit/blob/9fe7ac289f512e39bce6a2d5e31baeb98195519c/src/PqQuorum.sol#L44).

---

## What works today

### Observed

- **On `qorechain-diana`, 20–23 November 2026:** factory deploy and Scenes 1–4 (release, relayer delivery, five classical-key refusals, one-arbiter refusal, 2-of-3 70/30 split, early and real-wait `autoRelease`); a practice escrow and a Courier-carried file released to the stored freelancer (21 November); Scene 5 silent-panel timeout on Escrow C (50/50 default split); Scene 6 on Escrow D (`HavenEscrowV2`), where the client's receipt made the silent panel pay the freelancer in full. Every hash: [`docs/EVIDENCE.md`](docs/EVIDENCE.md).
- **Re-checks:** `npm run evidence` **134 passed, 0 failed** (130 recorded hashes plus 4 `HavenEscrowV2` state checks; re-run 1 December 2026). `/record` **Verify all** passed at 390px and 1440px (21 November 2026; again in the 30 November video recording). `/attack`: 13 of 13 rows as expected (28 November 2026).
- **CI:** GitHub Actions `.github/workflows/test.yml` is green on `master` (run `46550521431`, 1 December 2026): the `test` job (vectors, `forge test` 100 passed, typecheck, `npm run test:ts`, `npm run cbom:check`) and the `web` job (typecheck, 46 Vitest unit tests, Playwright smoke at 390px and 1440px).

### Deliberately absent

- **Mainnet deployment:** `pqcVerify` and `pqcKeyStatus` are on Diana testnet only.
- **Admin, owner, fee, or upgrade role:** excluded so no third party can alter terms or redirect funds.
- **On-chain deliverable storage:** only the commitment hash is on chain.
- **Automated DEX swap:** Pool 2 quoted 178,034 fUSD base units for 6 QOR (3,100,000 needed), so `scripts/fund-client.ts` refuses to swap and uses faucet `MsgConvertCoin`.

---

## Known limits

- **Two colluding arbiters (biggest product risk):** any two can sign any split from 0 to 10000 bps and combine their Shamir shares to decrypt the deliverable.
- **Testnet-only PQC precompiles (biggest dependency risk):** mainnet depends on QoreChain enabling `pqcVerify` and `pqcKeyStatus` there.
- **Browser checks need the testnet RPC:** if `https://evm-testnet.qore.host` is down, `/record` says `"Could not reach the testnet"` and never fakes a pass. `/record` covers only recorded transactions: the two steps refused before broadcast have no hash, `autoRelease` has no signature, and Scene 2's `cancel` reverts `WrongStatus` before the signature is read.
- **The receipt gate is narrow:** only `HavenEscrowV2` reads `DeliveryReceipts` (Escrows A–C, the practice and Courier-carry escrows are `HavenEscrow`), only to decide what a silent panel pays, and only if recorded before anyone calls `resolveTimeout`. It also trusts Courier's `DeliveryReceipts` code (no owner or upgrade path; code hash checked at deploy). Only Escrow D ran with it.
- **No off-chain recovery; public metadata:** lost ciphertext or shares cannot be rebuilt; parties, amounts, deadlines, and commitments are public.
- **Demo timings:** 120-second review and 60/180-second arbiter timeouts were used so scenes could run in real time; real jobs should use ~14 days.
- **No explorer source verification** on Diana; compiler settings (`0.8.28`, optimizer 200 runs, `via_ir`) are in `foundry.toml`.
- **No users yet:** all runs are our own testnet proofs. Next: an external Solidity + post-quantum audit, then mainnet once the precompiles are enabled there.

---

## Run locally

Prerequisites: **Node 22** and **Foundry** (`forge`).

```bash
git clone --recurse-submodules https://github.com/datharnu/haven-escrow
cd haven-escrow
npm ci

# Offline contract, TypeScript, vector, and cryptography checks (no chain, no keys)
forge test
npm run test:ts
npm run typecheck
npm run cbom:check
npm run audit:check    # the 18 V1 and V2 Stage 1 QCAI findings re-checked against src/

# Live testnet hash verification (no keys required)
npm run evidence

# Local web app (http://localhost:3020 — replay + browser verify + practice desk)
npm ci --prefix apps/web   # once: the web app has its own dependencies
npm run web
```

Web app checks (in `apps/web`): `npm run typecheck`, `npm run test:unit` (46 tests), `npm run build`, `npm run smoke` (Playwright at 390px and 1440px).

Live transaction scripts (`npm run deploy`, `npm run fund-client`, `npm run scene:1`, `npm run rehearse`, `npm run scene:3`, `npm run scene:4`, `npm run scene:5`, `npm run deploy:v2`, `npm run scene:6`) read private keys from `~/.haven/<name>.env` (mode `0600`, never committed) and throw `already ran` once their report in `deployments/` has `ok: true`. The two `HavenEscrowV2` scripts only read the chain and print a plan with per-account costs unless they are given `--broadcast`.

---

## Repository map

| Path | Responsibility |
| --- | --- |
| `src/HavenEscrow.sol`, `src/EscrowFactory.sol` | V1 milestone escrow (immutable parties, up to 8 milestones, `PqAuth` / `PqQuorum`) and its factory (`new`, no clones) |
| `src/HavenEscrowV2.sol`, `src/EscrowFactoryV2.sol`, `src/IDeliveryReceipts.sol` | V1 plus the client's delivery receipt (`acknowledge`, `receivedSplitBps`), factory pinned to one `DeliveryReceipts` |
| `src/EscrowArgs.sol` | Action names and argument hashes every signature binds |
| `src/ts/` | ML-DSA-87 signer (`escrow.ts`), AES-256-GCM + ML-KEM-1024 QoreSeal + Shamir deliverable (`deliverable.ts`), receipt gate (`receipt-gate.ts`) |
| `lib/haven-pq-kit/` | Vendored `haven-pq-kit` v0.1.0 (`PqAuth`, `PqQuorum`, precompile wrappers) |
| `test/`, `test/ts/` | 111 Foundry tests (`forge test` prints 100) and 23 TypeScript tests; `test/courier/` holds a copy of Courier's `DeliveryReceipts` |
| `apps/web/` | Next.js 16 app: `/` (rule and refusals), `/attack`, `/record` (scene replay, V2 receipt panel, browser PQC verifier), `/practice` |
| `scripts/` | Deploy and scene scripts, `evidence.ts` (134 checks), `cbom.ts`, `audit-names.ts`, `vectors.ts` |
| `deployments/`, `cards/`, `vectors/` | Recorded testnet reports, public ML-KEM-1024 cards, signed-message byte vectors |
| `docs/` | [`EVIDENCE.md`](docs/EVIDENCE.md), [`AUDIT.md`](docs/AUDIT.md), `audit/` (four QCAI PDFs), [`kits.md`](docs/kits.md), [`DEMO.md`](docs/DEMO.md) |

---

## Testnet addresses

<a id="evidence-testnet-addresses"></a>

Network `qorechain-diana` (EVM chain ID `9800`). Parties' `qor1…` forms, Courier's Carol, and `SpikeTarget`: [`docs/EVIDENCE.md`](docs/EVIDENCE.md#evidence-testnet-addresses).

| Contract / role | Address |
| --- | --- |
| `EscrowFactory` (V1) | `0xf30bfc219987E60e849D5cF9e7351b7380eEc09B` |
| Escrow A / B / C (V1) | `0xE22ff1Cd5d4B9a496C68FeD4946f2cE1dd8954Bd` / `0xffd1a9375Ab108Ebe0E439574b5e1D7aA050121A` / `0xB4410fcC2348212e22c10c1ed302f17225F6F49b` |
| Practice / Courier-carry escrow (V1) | `0xb0d8Da3B7979120E6877016810D39a792a3Bdf90` / `0x14312980702C0e2c9b85f3478ba9396e59054706` |
| `EscrowFactoryV2` / Escrow D (`HavenEscrowV2`) | `0x9b6b91f20C6Fbb198d2c84000a7d5854c1F72856` / `0x5f355a9fefc20D13FA99588a70Aa0de635C669da` |
| Courier's `DeliveryReceipts` | `0x06b52afc4a151b0efa260e2adcdf2d477632cb56` |
| fUSD (ERC-20, 6 decimals) | `0x97143B771D34ddb9130b807b135Ae675A5a963CA` |
| Client / freelancer (Scenes 1–4, 6) | `0xB911fD43FC85826947d1E11084e594f8b9D466bf` / `0x4D0D492100220F97d07fEa68612fee70ff037764` |
| Arbiters 1 / 2 / 3 | `0x55937e32E4B3Bd62a49CB7726fB64E7f9AAd945C` / `0x00fb3E9Bf1A0cb4DF325010004a59722f0c6a248` / `0xf81E6299CeC4E0Cf16Fd5D014D13083DeEc61065` |
| `spike` (deployer and relayer, not a party) | `0xaC52f45E6787c08E3B22f45e7f35803Fc13e7396` |
| PQC precompiles | `pqcVerify` `0x…0a01`, `pqcKeyStatus` `0x…0a02` |

---

## Credits

From `package.json`, `apps/web/package.json` (versions as resolved in each `package-lock.json`) and `git submodule status`; licences from each package's own `package.json`; transitive dependencies not listed.

- **QoreChain kits:** `@qorechain/sdk` 0.14.0, `@qorechain/evm` 0.14.0, `@qorechain/pqc` 0.2.3, `@qorechain/qoreseal` 0.1.0, `@qorechain/qoresign` 0.1.0 (root and web app); `@qorechain/mcp` 0.1.1 (`npm run evidence`); `@qorechain/qorescan` 0.1.0 (dev, `npm run cbom:check`); `@qorechain/qorex-types` 0.1.0 and `@qorechain/wallet-adapter` 0.6.0 (`/practice`); all Apache-2.0. viem 2.47.6 (MIT); `@cosmjs/stargate` 0.39.0 and `cosmjs-types` 0.9.0 (Apache-2.0, web app).
- **Post-quantum and crypto:** `haven-pq-kit` v0.1.0 (Apache-2.0; submodule `lib/haven-pq-kit` at `9fe7ac289f512e39bce6a2d5e31baeb98195519c` and npm `github:datharnu/haven-pq-kit#v0.1.0`, [repository](https://github.com/datharnu/haven-pq-kit)); its `PqAuth` / `PqQuorum` interface follows the public design of [`qore-pq-kit`](https://github.com/Adityaakr/qore-pq-kit) by Adityaakr (Apache-2.0), implementation written for Haven. `@noble/ciphers` 2.4.0 and `@noble/hashes` 2.4.0 (MIT); `shamir-secret-sharing` 0.0.4 (Apache-2.0).
- **Contracts toolchain:** Foundry (`forge`), Solidity 0.8.28 (optimizer 200 runs, `via_ir`); `forge-std` v1.17.0 (MIT OR Apache-2.0, submodule `lib/forge-std` at `f3dae6e6ee381f25eb6a246f7da9b85c91a68219`, [repository](https://github.com/foundry-rs/forge-std)).
- **Web app:** Next.js 16.4.6, React and React DOM 19.1.1, Tailwind CSS and `@tailwindcss/postcss` 4.1.17 (MIT); `@fontsource/familjen-grotesk`, `@fontsource/fragment-mono`, `@fontsource/newsreader` 5.3.0 (OFL-1.1).
- **Testing and tooling:** TypeScript 5.6.3 (Apache-2.0), `tsx` 4.19.4, `@types/node` 22.19.1, Vitest 3.2.4 (MIT); `@playwright/test` 1.65.1 (Apache-2.0), `@types/react` 19.1.16, `@types/react-dom` 19.1.9 (MIT), dev dependencies of `apps/web`.
- **Prior work:** the rule shape ("a stored payment line with no other recipient") comes from the author's earlier project [Meter](https://github.com/datharnu/Meter); all contracts here were written fresh for QoreChain. **Courier** (Haven family): `HavenEscrowV2` reads Courier's deployed `DeliveryReceipts` (tests use a copy in `test/courier/DeliveryReceipts.sol`; `apps/web/vendor/courier/` holds copied receipt and file code); Courier carried the file for escrow `0x14312980702C0e2c9b85f3478ba9396e59054706`. Steward does not call this escrow.
- **Demo video** (not in this repository): Remotion; ElevenLabs synthetic narration; Mixkit track "Vastness" (see [AI disclosure](#ai-disclosure)).

---

## AI disclosure

AI coding assistants were used under human direction to write code, tests, web UI, and documentation; the commit-by-commit record is in [`AI_USAGE.md`](AI_USAGE.md). Commits `4d66bf5`, `a55c534`, and `8fda522` (21 November 2026) were written in Cursor with Grok 4.7; earlier commits `6343063`–`7280e84` do not record a model; later merge resolution and README restructuring used Antigravity. `HavenEscrowV2` (contract, tests, scripts, `/record` panel) and the audience copy were drafted with Claude Code under human direction on 23 November 2026.

The demo video (23 November 2026) was built in Remotion with Claude Code (Claude Opus 5.5) from this repository's recorded evidence; the human reviewed and approved every script. Narration is a synthetic ElevenLabs voice; the background track is Mixkit's "Vastness". The 30 November 2026 cut adds a live-site recording of `/record`, labelled "Live site · recorded 30 Nov 2026 · unedited".

**Decisions made explicitly by the human:**
- The single invariant: funds leave only to the two named parties, requiring a fresh ML-DSA-87 signature or an accepted timeout.
- Keeping status-before-signature checks (`WrongStatus` on cancelling a delivered milestone) instead of reordering to chase `SignatureInvalid`.
- Refusing to add fake functions (`withdraw`, `admin`, `setFee`) to inflate the 35/100 QCAI score.
- Refusing an unfavorable Pool 2 swap and converting faucet fUSD via `MsgConvertCoin` instead.
- Locking finished scene scripts against re-runs (`already ran`) and deploying/confirming `https://havenesc.vercel.app` on Vercel.

---

## Built during the hackathon

Built during **Build Before Q-Day** (November 2026; deadline 2 December 2026 at 23:59 UTC). First commit: `6343063` on **20 November 2026** (`Add the Apache-2.0 license.`); how each part was written: [`AI_USAGE.md`](AI_USAGE.md). Licence: **Apache-2.0** (`LICENSE`). Open-source libraries, kits and design references: [Credits](#credits).
