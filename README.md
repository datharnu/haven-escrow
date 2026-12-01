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
<p align="center"><a href="https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view">Demo video (2:37)</a> · <a href="https://havenesc.vercel.app">Live demo</a> · <a href="https://havenesc.vercel.app/attack">Try to break it</a> · <a href="https://havenesc.vercel.app/record">Verify all (no wallet)</a> · <a href="https://havenesc.vercel.app/practice">Practice desk</a> · <a href="#judge-it-in-5-minutes">Judge in 5 minutes</a> · <a href="#proof-table">Proof table</a></p>

<p align="center">
  <a href="https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view"><img src="docs/video-cover.jpg" width="880" alt="Watch the Haven Escrow demo" /></a>
  <br />
  <sub><a href="https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view">▶ Watch demo (2:37)</a></sub>
</p>

Built for freelancers in Nigeria and across Africa who are paid by clients abroad. Their money usually waits on someone else first: a platform that can hold a payout for review, a card payment the client can charge back after the work is delivered, a platform account that can be frozen, and a cross-border transfer that can take days to settle. Haven Escrow holds each milestone in a contract on QoreChain instead. Once an escrow is created, only the two named addresses can ever receive funds — a stolen secp256k1 key, a rogue relayer, or a lone arbiter cannot redirect or release a cent — and the contract has no owner, admin, or upgrade key that could hold or freeze it.

Tunde, a developer in Lagos, takes a two-milestone job worth 2,000 fUSD from Maya, a client in Berlin. Even if an attacker steals Maya's classical wallet key after she funds the escrow, five different release attempts move **0.00 fUSD** — every payout still requires a fresh ML-DSA-87 signature from Maya, a 2-of-3 arbiter split, or the review timeout both accepted at creation. With `HavenEscrowV2`, Maya also cannot pretend she never got the work: if her device signed a delivery receipt for Tunde's file and she then disputes and goes silent, a silent arbiter panel pays Tunde in full instead of splitting the milestone.

| What was tested on QoreChain Diana testnet | Measured result |
| --- | --- |
| Client releases milestone 0 after delivery | 1.000000 fUSD paid to the named freelancer |
| Client's own classical secp256k1 key tries five ways to take milestone 1 | **0.000000 fUSD moved** — all five attempts refused |
| Dispute with one arbiter, then two of three signing a 70/30 split | One arbiter refused; two paid 0.700000 fUSD to freelancer and 0.300000 fUSD to client |
| Review timeout (120-second demo window on Escrow B) | Early claim refused; claim after timeout paid 1.000000 fUSD with no new signature |
| Client disputes after their own device receipted the file; arbiters stay silent (`HavenEscrowV2`, Escrow D) | Receipts from another key or over another hash refused; with the client's receipt recorded, `resolveTimeout` paid **0.100000 fUSD to the freelancer, 0 to the client** ([hashes](#evidence-delivery-receipt-gate-23-november-2026)) |

**Why not an existing escrow or multisig?** Standard EVM escrows authorize payouts with `msg.sender` (secp256k1), so a stolen classical key — or a future quantum break of ECDSA — can release or redirect funds. Haven Escrow requires fresh ML-DSA-87 signatures checked by QoreChain's `pqcVerify` precompile, and goes further than a PQ-signed release:
- **No recipient argument anywhere.** Every payout goes to the `client` or `freelancer` fixed at creation; a valid signature can only choose *whether* and *how much*, never *to whom*.
- **`msg.sender` carries no authority.** Any relayer can submit a signed `deliver`, `release`, `dispute`, `cancel`, or `resolve`; none can alter it.
- **Disputes settle by a 2-of-3 arbiter ML-DSA-87 quorum** at any basis-point split, or by a split both parties agreed at creation if the arbiters stay silent.
- **Review timeout:** a client who goes silent after delivery cannot hold the money; after the agreed period anyone can call `autoRelease` to pay the freelancer, with no new signature.
- **The client can't pretend they never got the work (`HavenEscrowV2`).** Their own ML-DSA-87 receipt on chain turns a stalling dispute into a full payout to the freelancer if the arbiters stay silent. Anyone can record on the escrow a receipt from Courier's `DeliveryReceipts` that the client's key signed over the milestone commitment (`DeliveryReceipts` checked it with `pqcVerify` when it stored it); `resolveTimeout` then pays `receivedSplitBps` (10000 bps in the demo) instead of the 5000 bps default. A receipt from any other key, over any other hash, or for another escrow or milestone is refused. Recorded on testnet on Escrow D on 23 November 2026.
- **Encrypted deliverable:** the file key is sealed to the client with ML-KEM-1024 and Shamir-split 2-of-3 across the arbiters; only a hash is on chain. A Courier delivery-receipt flow was run end to end on testnet.
- **Checked, not just signed:** both QCAI audit stages committed for `HavenEscrow` and for `HavenEscrowV2`, 111 Foundry tests including fuzz and invariants (64 for `HavenEscrow`, 47 for `HavenEscrowV2`; `forge test` prints 100 because it counts each invariant suite (6 invariants for `HavenEscrow`, 7 for `HavenEscrowV2`) as one test), and every testnet hash re-checkable with `npm run evidence`.

**Audit score in context:** both QCAI reports on `HavenEscrow` score 35/100, and all 12 findings are false positives: 8 name functions that don't exist in `src/` (`withdraw`, `setFee`, `calculateFee`, `deposit`, `getBalances`), and 4 name categories (admin, balance-update, transfer, batch functions) whose issue the code does not have. `HavenEscrowV2` Stage 1 (24 November 2026) also scores 35/100 with 6 findings that cite functions not in the paste; five are false positives, and the `transfer()` one is answered by `_pay`'s return check and named regression tests. V2 Stage 2 (28 November 2026) scores 78/100 on the same, unchanged source; its 6 findings name real functions, and each is answered in the code with no change needed. Each finding is mapped in [`docs/AUDIT.md`](docs/AUDIT.md); `npm run audit:check` re-checks all 18 against the source.

**What is the biggest risk?** Two colluding arbiters out of three can sign any basis-point split between the two parties and combine their two Shamir shares to decrypt the deliverable; the chain does not judge fairness. In addition, the PQC precompiles (`pqcVerify` and `pqcKeyStatus`) live on QoreChain Diana testnet today, not mainnet.

**How can a judge try it right now?** Open [havenesc.vercel.app/record](https://havenesc.vercel.app/record) and click **Verify all** to check every recorded ML-DSA-87 signature live against QoreChain Diana in the browser with no wallet, or clone the repo and run `npm run evidence` (134 checks, no keys needed).

## Proof table

The on-chain artefacts behind the results above, on QoreChain Diana testnet (`qorechain-diana`, EVM chain ID `9800`). Every other hash is in the [evidence sections](#evidence-testnet-addresses).

**How to open these.** The explorer starts on mainnet: if a link says "Transaction not found", press **Testnet** once in its header (it reloads the same page and remembers the choice). Each **JSON** link reads the same record straight from the Diana REST API and needs no switch. EVM (`0x…`) transactions travel inside a Cosmos transaction and the explorer indexes only that carrier, so their **explorer** link opens the carrier (a different hash, holding one `MsgEthereumTx`), while the **JSON** link finds it by the `0x` hash. A refused (reverted) EVM call still shows "success" on the explorer because its fee was paid: the refusal is `"ethereumTxFailed": "execution reverted"` in the JSON, and receipt status `0x0` in `npm run evidence` and on [/record](https://havenesc.vercel.app/record) (**Verify all**).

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

The other two classical-key attempts in Scene 2 (a `release(1)` with no open EVM window, and a classical `MsgOpenEVMWindow`) were refused by the node before broadcast, so they have no hash; [/record](https://havenesc.vercel.app/record) shows them. To check everything at once with no wallet: [/record](https://havenesc.vercel.app/record) (**Verify all** re-verifies every recorded ML-DSA-87 signature in the browser), [/attack](https://havenesc.vercel.app/attack) (replays the accepted calls with one thing changed and shows each refusal), [/practice](https://havenesc.vercel.app/practice) (create and attack a live 0.1 fUSD escrow), or `npm run evidence` from a clone (134 checks, no keys). Audit: [`docs/AUDIT.md`](docs/AUDIT.md) maps every QCAI finding to the code; the four QCAI reports are in [`docs/audit/`](docs/audit/).

---

## Contents

1. [The problem](#the-problem)
2. [How it works](#how-it-works)
3. [Hardest technical decision](#hardest-technical-decision)
4. [Judge it in 5 minutes](#judge-it-in-5-minutes)
5. [Where each attack or failure stops](#where-each-attack-or-failure-stops)
6. [Rubric and track mapping](#rubric-and-track-mapping)
7. [What works today](#what-works-today)
8. [Known limits](#known-limits)
9. [Run locally](#run-locally)
10. [Repository map](#repository-map)
11. [Roadmap](#roadmap)
12. [Traction](#traction)
13. [Built during the hackathon](#built-during-the-hackathon)
14. [Credits](#credits)
15. [AI disclosure](#ai-disclosure)
16. [Evidence: testnet addresses](#evidence-testnet-addresses)
17. [Evidence: deploy, fund, and four scenes (20 November 2026)](#evidence-deploy-fund-and-four-scenes-20-november-2026)
18. [Evidence: practice escrow and Courier carry (21 November 2026)](#evidence-practice-escrow-and-courier-carry-21-november-2026)
19. [Evidence: delivery receipt gate (23 November 2026)](#evidence-delivery-receipt-gate-23-november-2026)
20. [Evidence: precompile spike results](#evidence-precompile-spike-results)
21. [Evidence: two-stage QCAI audit findings](#evidence-two-stage-qcai-audit-findings)
22. [Evidence: Foundry tests, fuzzing, and invariants](#evidence-foundry-tests-fuzzing-and-invariants)
23. [Evidence: design decisions and cost breakdown](#evidence-design-decisions-and-cost-breakdown)

---

## The problem

**Who it is for.** A freelancer in Lagos, Accra, or Nairobi working for a client in Europe or North America is usually paid through a platform, a card, or a bank transfer. Each puts someone else between the work and the money: the platform can hold a payout or freeze the account, the card issuer can reverse the payment after delivery, and the cross-border transfer can take days. Haven Escrow removes those holders from the milestone itself. The freelancer can check on chain that a milestone is funded before starting; after delivery the client cannot refund alone; no admin key exists; and a release is one transaction to the address fixed at creation. It does not convert tokens to naira or any other currency, and fUSD on testnet has no value. `HavenEscrowV2` adds the answer to "I never got the file": the client's own signed delivery receipt, recorded on the escrow, makes a silent arbiter panel pay the freelancer in full.

Private key compromises accounted for **43.8%** of all cryptocurrency stolen in 2024 ($2.2 billion total), and total stolen crypto surpassed **$3.4 billion** in 2025 ([Chainalysis, Dec 2024](https://www.chainalysis.com/blog/crypto-hacking-stolen-funds-2025/); [Dec 2025](https://www.chainalysis.com/blog/crypto-hacking-stolen-funds-2026/)).

On an ordinary EVM chain, the same secp256k1 key that submits a transaction also authorizes payouts. If a client's or freelancer's classical key is phished, leaked, or eventually broken by a quantum adversary, whoever holds that key can release funds or redirect them to their own address.

Haven Escrow narrows the blast radius to a single rule: **funds can leave an escrow only to the client or the freelancer fixed at creation, and every release requires either a fresh post-quantum ML-DSA-87 signature or a timeout both parties already accepted.**

---

## How it works

An escrow fixes five registered ML-DSA-87 identities at creation: one client, one freelancer, and three arbiters (stored in ascending address order). Every payout function — `release`, `autoRelease`, `refund`, `resolve`, `resolveTimeout`, `cancel`, and `sweep` — pays only the immutable `client` or `freelancer` address. No function takes a recipient parameter.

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

- **Sender is not the signer.** `msg.sender` is ignored on `deliver`, `release`, `dispute`, `cancel`, and `resolve`. A third-party relayer can pay gas and submit a signed call without holding any authority over the milestone, amount, split, or recipient.
- **Post-quantum verification on chain.** At deployment, `PqAuth.init` calls `pqcKeyStatus` (`0x0000000000000000000000000000000000000a02`) for all five parties and reverts if any key is missing, uses the wrong algorithm, or lacks proof of possession. Every signed action calls `pqcVerify` (`0x0000000000000000000000000000000000000a01`) over the chain ID, escrow address, signer, action, per-party nonce, deadline, and milestone arguments.
- **Timeouts are agreed terms, not new decisions.** `autoRelease` pays the freelancer after `deliveredAt + reviewPeriod` with no new signature. `resolveTimeout` applies `defaultSplitBps` (5000 bps in the demo, remainder to the client) if the arbiters stay silent past `disputedAt + arbiterTimeout`. Boundary seconds belong to the earlier action (`<=` vs. `>`).
- **Encrypted deliverables stay off chain.** The file is encrypted with a random 32-byte AES-256-GCM key, sealed to the client's ML-KEM-1024 key with QoreSeal, and split 2-of-3 with Shamir secret sharing (each share sealed to one arbiter). Only the commitment hash is stored on chain. One arbiter cannot read the file; two together can.

### Delivery receipt gate (`HavenEscrowV2`)

`HavenEscrowV2` (`src/HavenEscrowV2.sol`) is `HavenEscrow` plus one piece of evidence, created by a new `EscrowFactoryV2`. `src/HavenEscrow.sol` and `src/EscrowFactory.sol` are not edited, so the deployed factory, Escrows A–C, the practice and Courier-carry escrows, and every recorded hash stay valid (`EscrowFactory` still builds to the same 11,922 bytes). Delivery, the review timeout, `autoRelease`, `release`, `dispute`, `refund`, `cancel`, `sweep`, and the arbiters' `resolve` behave exactly as in `HavenEscrow`.

```mermaid
flowchart LR
    D[Delivered] -->|dispute + ML-DSA-87| DS[Disputed]
    D -->|acknowledge: client's receipt| D
    DS -->|acknowledge: client's receipt| DS
    DS -->|2-of-3 arbiters, any split| RS[Resolved]
    DS -->|arbiterTimeout passed, receipt recorded| RF[Resolved: receivedSplitBps]
    DS -->|arbiterTimeout passed, no receipt| RD[Resolved: defaultSplitBps]
```

- **One new term, fixed at creation:** `receivedSplitBps` (0–10000), the freelancer's share a silent panel pays when the client's receipt is on record. The demo uses 10000 (all of it to the freelancer); `defaultSplitBps` stays 5000.
- **`acknowledge(m, conversationId, counter, parts)` records the receipt.** Anyone may call it while the milestone is `Delivered` or `Disputed`; `msg.sender` chooses nothing and no argument is a recipient. It sets `receivedAt = block.timestamp` only if (1) `keccak256(abi.encode(address(this), m, parts))` equals the stored commitment — the `commitmentOf` layout (ciphertext, client envelope, three arbiter envelopes), so the commitment is bound to this escrow and this milestone — and (2) `DeliveryReceipts.receipt(conversationId, counter, commitment, client)` returns a non-zero `recordedAt`, where `DeliveryReceipts` is the address the factory fixed at creation and `client` is the stored client. Otherwise it reverts `CommitmentMismatch` or `NoReceipt`. It runs once per milestone (`AlreadyReceived`), emits `Received(m, conversationId, counter, recordedAt)`, and changes no timing. `receivedAt` is public in `milestone(m)`.
- **`resolveTimeout` reads it.** After `disputedAt + arbiterTimeout` with no arbiter ruling, it pays `receivedSplitBps` if `receivedAt != 0`, otherwise `defaultSplitBps`. Two arbiters can still sign any split with `resolve`; for them the receipt is evidence, not a rule.

**What `DeliveryReceipts` proves.** Courier's `DeliveryReceipts` (`0x06b52afc4a151b0efa260e2adcdf2d477632cb56`; its runtime code hash `0xcedfc1642c2ec50dc06b3b67975ebfbb6938204aa8a8774dba19769e9114391f` equals Courier's own build of `src/DeliveryReceipts.sol`, and `npm run deploy:v2` re-checks it) stores a receipt only inside `record`, after `PqAuth.verify(recipient, message, signature)`: that call loads `recipient`'s key from `pqcKeyStatus` (registered, ML-DSA-87, possession proven, 2,592 bytes) and checks the 4,627-byte signature with `pqcVerify` over `abi.encode(keccak256("courier.receipt.v1"), chainid, conversationId, counter, ciphertextHash, recipient)`. It then stores `{submitter, recipient, recordedAt}` under `keccak256(conversationId, counter, ciphertextHash, recipient)`; it never overwrites or deletes one, and it has no owner. So a receipt stored under `recipient = client` means the client's registered ML-DSA-87 key signed that hash. A receipt naming the client but signed by another key is refused by `DeliveryReceipts` itself (`SignatureInvalid`); a valid receipt signed by another key is stored under that key's address, where the escrow does not look. The submitter has no role. The signed message names neither the `DeliveryReceipts` contract nor the escrow; the escrow pins one `DeliveryReceipts`, and the commitment binds the escrow and the milestone.

**What the client's device signs.** Courier's usual receipt is over `keccak256(ciphertext)`. For the escrow, the client's device recomputes the commitment from the bundle it received, opens the file with its ML-KEM-1024 key, and then signs Courier's receipt message with `ciphertextHash` set to that commitment (`clientReceiptFor` in `src/ts/receipt-gate.ts`). A receipt over the ciphertext alone does not count: it does not cover the client envelope that carries the file key.

**Ordering, and what it does not prove.**
- The receipt only helps when it exists. A client who disputes right after delivery and never signs a receipt gets exactly `HavenEscrow`'s outcome: the arbiters decide, or the default split if they stay silent.
- The freelancer, or anyone holding the client's stored receipt, can record it at any time while the milestone is `Delivered` or `Disputed`, before or after the client's dispute. Anyone may call `resolveTimeout` once the arbiter timeout passes, so the receipt has to be recorded before that call; after resolution `acknowledge` reverts `WrongStatus` and cannot change a split.
- It cannot be recorded for another escrow or milestone: the commitment check fails (`CommitmentMismatch`), and a commitment made properly for the other escrow is a hash the client never signed (`NoReceipt`).
- It proves the client's device signed for the sealed file matching the commitment. It does not prove the work is good, and it cannot prove the client's software opened the file before signing. A client with a real complaint should get two arbiters to rule; a silent panel is what the receipt decides.
- The freelancer must call `deliver` before the milestone deadline and before handing over the file key; a file sent but not committed by the deadline can still be refunded.

---

## Hardest technical decision

**Keeping the contract minimal and refusing to chase a broken automated audit score.**

The Build Before Q-Day Post-Quantum dApp track requires a two-stage QCAI dashboard audit. Both runs against `src/HavenEscrow.sol` scored **35/100** (all 12 findings false positives: 8 name functions that don't exist in `src/`, e.g. `withdraw`, `setFee`; 4 name categories such as admin functions; each mapped in `docs/AUDIT.md`, re-checked by `npm run audit:check`). The named functions — `withdraw`, `setFee`, `calculateFee`, `deposit`, `getBalances` — and any admin role exist nowhere in `src/`. Adding a `withdraw(address)` or admin setter to satisfy the scanner would have directly broken Haven Escrow's core invariant ("no function takes a recipient"). We left the contract unchanged, documented all 12 false positives with exact code and test references below, and kept status-before-signature checks intact even though `cancel` on a `Delivered` milestone returns `WrongStatus` instead of `SignatureInvalid` (because a delivered milestone is already past cancellation).

---

## Judge it in 5 minutes

Everything below runs on QoreChain Diana (`qorechain-diana`, EVM chain ID `9800`) using test fUSD with no real value. If the live testnet RPC is unreachable, `/record` still replays all four recorded scenes and displays `"Could not reach the testnet"` rather than a false pass (see [Known limits](#known-limits)).

1. **Try to break it (no wallet, no setup).**
   Open [havenesc.vercel.app/attack](https://havenesc.vercel.app/attack) and click **Run all attacks**. Each group starts from a call the testnet really accepted (Escrow A's ML-DSA-87 release, Escrow D's receipt recording and its silent-panel timeout), replays it with `eth_call` against the chain state of the block just before it ran, and changes one thing per row: a flipped signature byte, a moved deadline, a forged `release(uint256,address)`, a replay, another sender, Carol's receipt, a ciphertext-only receipt, changed deliverable parts, an early timeout. A row counts only if the contract answers with the outcome it aims at; on 28 November 2026 all 13 rows did (3 controls accepted, 2 other-sender replays accepted, 8 refusals with the targeted error).

   *What it can't show:* it simulates calls, so the node's refusals before broadcast (no open EVM window, a classical window request) are shown by the recorded attempts on `/record`; it needs the testnet RPC to serve past blocks.
2. **Browser replay and live signature check (no wallet, no setup).**
   Open [havenesc.vercel.app/record](https://havenesc.vercel.app/record) and click **Verify all**. The page reads each recorded transaction from `https://evm-testnet.qore.host`, rebuilds the exact ML-DSA-87 message, fetches the signer's key from `pqcKeyStatus`, verifies the 4,627-byte signature in JavaScript via `@qorechain/pqc`, and matches `Released`/`Resolved` and fUSD `Transfer` logs against `client()` and `freelancer()`. It sends no transactions and holds no keys.

   *What it can't show:* the two classical-key attempts refused before broadcast have no transaction to read, `autoRelease` has no signature to check, and Scene 2's `cancel` reverts on its status check before any signature is read (see [Known limits](#known-limits)).
3. **Interactive practice desk (browser identities, optional faucet).**
   Open [havenesc.vercel.app/practice](https://havenesc.vercel.app/practice) to generate five fresh local browser identities, fund from the Diana faucet or QoreX, create a live 0.1 fUSD escrow, rehearse the classical-key attack, and run the **Courier delivers, Escrow pays** flow.

   *What it can't show:* a live escrow here needs test QOR and fUSD from the faucet or QoreX first; with no funds, use `/record` and the recorded scenes instead.
4. **One-command hash verification from a clone (no keys).**
   ```bash
   git clone --recurse-submodules https://github.com/datharnu/haven-escrow
   cd haven-escrow
   npm ci
   npm run evidence
   ```
   `npm run evidence` reads `deployments/*.json` and re-checks every recorded hash on `qorechain-diana` via `@qorechain/mcp`. On 23 November 2026, after Scene 6, it printed **134 passed, 0 failed** (re-run on 1 December 2026: 134 passed, 0 failed) (98 passed before Scene 6; 68 passed after the four scenes on 20 November 2026; 79 passed after the Courier carry on 21 November 2026). It takes about 3–4 minutes: it reads every hash from the testnet one by one.
5. **Offline contract, TypeScript, and CBOM tests (no chain, no keys).**
   ```bash
   forge test
   npm run test:ts
   npm run cbom:check
   ```
   `forge test` runs 111 Foundry tests, 0 failures; its summary line reads `100 tests passed` because it counts each invariant suite (6 invariants for `HavenEscrow`, 7 for `HavenEscrowV2`) as one test, and lists each invariant as `[PASS]` above it. `npm run test:ts` runs 23 TypeScript tests. `npm run cbom:check` verifies no contract uses `ecrecover` or bypasses the two PQC precompiles, and proves it still catches `ecrecover` against `scripts/fixtures/ecrecover/`.

---

## Where each attack or failure stops

- **Classical key calls `release` with no open EVM window:** refused before broadcast by the QoreChain node (`no open EVM authorisation window`); no transaction hash is created.
- **Classical key calls `MsgOpenEVMWindow` without hybrid PQC signature:** refused by QoreChain with `code 20` (`hybrid PQC signature required`); no window opens.
- **Classical key sends a junk 4,627-byte signature inside a window the real client opened:** reverted on chain with `SignatureInvalid` at `pqcVerify` (`0x…0a01`); 0.000000 fUSD moved.
- **Attacker replays milestone 0's valid ML-DSA-87 signature on milestone 1:** reverted on chain with `SignatureInvalid` (nonce and milestone index are bound in the signed message); 0.000000 fUSD moved.
- **Attacker calls a forged `release(uint256,address)` to redirect funds:** reverts immediately; no function on `HavenEscrow` accepts a recipient address.
- **Rogue relayer alters milestone, amount, split, or payee before submitting:** signature check fails with `SignatureInvalid`; relayer can only submit verbatim or censor.
- **One arbiter tries to settle a dispute alone:** reverted on chain with `TooFew` (2-of-3 quorum required), and one Shamir share fails locally to open the deliverable.
- **Freelancer calls `autoRelease` before the review period ends:** reverted on chain with `TooEarly` (even at the exact boundary second `deliveredAt + reviewPeriod`).
- **All three arbiters stay silent after a dispute:** after `disputedAt + arbiterTimeout`, anyone can call `resolveTimeout` to apply the pre-agreed `defaultSplitBps` (5000 bps).
- **Reentrant token callback during payout:** reverted with `Reentrancy` (`lock` modifier) after `paidToClient`/`paidToFreelancer` is already updated (`test_v1_reentrantToken_cannotPayTwice`, `test_v2_reentrantToken_cannotPayTwice`).
- **Token returns `false` or reverts on payout:** reverted with `TransferFailed`; nothing is marked paid (`test_v1_pay_revertsTransferFailed_*`, `test_v2_pay_revertsTransferFailed_*`).
- **Attacker tries to `cancel` an already `Delivered` milestone:** reverted with `WrongStatus` before signature verification.

---

## Rubric and track mapping

### Judging rubric (official weights)

The [builder FAQ](https://build.qorechain.io/faq) scores every track on the same five criteria; jurors check the [track requirements](#track-requirements) under them. Each row points to evidence that already exists and can be checked in about a minute.

| Criterion (weight) | Where to check it (in about a minute) | Honest limit |
| --- | --- | --- |
| **Works as described (25%)** | Open [/record](https://havenesc.vercel.app/record) and click **Verify all**: every recorded ML-DSA-87 signature is re-verified in the browser against Diana, with no wallet. Open [/practice](https://havenesc.vercel.app/practice) to create and attack a live 0.1 fUSD escrow with fresh browser identities. From a clone, `npm run evidence` prints **134 passed, 0 failed** (no keys; about 3–4 minutes); `forge test` prints 100 passed, 0 failed (111 tests counting each invariant); `npm run test:ts` 23 and the web app's Vitest 46, 0 failed. Full path: [Judge it in 5 minutes](#judge-it-in-5-minutes). | Testnet only (`qorechain-diana`); fUSD has no value. `/practice` needs the Diana faucet or QoreX to fund its identities. `/record` checks only the recorded transactions, and the two steps refused before broadcast have no hash to read ([Known limits](#known-limits)). |
| **QoreChain tech usage (25%)** | `EscrowFactory` `0xf30b…c09B`, `EscrowFactoryV2` `0x9b6b…2856`, Escrow D `0x5f35…69da` ([addresses](#evidence-testnet-addresses)). `pqcVerify` / `pqcKeyStatus` call sites: [Where the PQC checks are](#where-the-pqc-checks-are-for-jurors). Every action ran in a scoped EVM window opened by a hybrid ML-DSA-87 transaction (a classical-only open was refused with `code 20`). All five parties registered ML-DSA-87 keys with proof of possession (`deployments/accounts.json`). The deliverable is sealed with QoreSeal to the client's ML-KEM-1024 key from the chain's key registry (`src/ts/deliverable.ts`). fUSD came in through `MsgConvertCoin` (`9270876C…`). `HavenEscrowV2` reads Courier's `DeliveryReceipts` on chain. `/practice` uses the QoreX types and wallet adapter; `npm run evidence` uses `@qorechain/mcp`; `npm run cbom:check` uses QoreScan. | The PQC precompiles live on Diana only. The deployer and relayer `spike` is shared by all four Haven entries, so the project page can show features proven by its other projects' transactions. Haven Escrow uses no AMM pool (`scripts/fund-client.ts` only quotes pool 2 and refuses to swap) and no smart account, whatever the page badges say. |
| **Post-quantum correctness and security (20%)** | Every payout needs a fresh ML-DSA-87 signature from the named party (`PqAuth.authorize`) or two of three arbiters (`PqQuorum`); the constructor checks `pqcKeyStatus` for all five parties. No function takes a recipient. Scene 2: the client's own classical key tried five ways and moved **0.000000 fUSD**; a replayed signature reverted `SignatureInvalid` (`0xd5634f54…`, [spike results](#evidence-precompile-spike-results)). [`docs/AUDIT.md`](docs/AUDIT.md) maps every QCAI finding to the code; `npm run audit:check` passes 12 of 12 (`HavenEscrow`) and 6 of 6 (`HavenEscrowV2`). `npm run cbom:check` passes. [`THREAT_MODEL.md`](THREAT_MODEL.md). | All three QCAI reports score 35/100 with findings that cite functions not in the code; `HavenEscrowV2` Stage 2 (28 November 2026) scored 78/100 on the same source, with 6 findings on real functions, none needing a change. No external audit. Foundry has no PQC precompiles, so contract tests use mock signatures; real ML-DSA-87 signatures are proven on testnet. Two colluding arbiters can choose any split and open the deliverable. |
| **Originality (15%)** | `HavenEscrowV2`: the client's own ML-DSA-87 delivery receipt (signed on Courier's `DeliveryReceipts` over the milestone commitment) decides a dispute the arbiter panel leaves silent. Escrow D paid the freelancer `+100,000` and the client `0` after the client disputed and went silent; receipts from another key or over another hash were refused ([evidence](#evidence-delivery-receipt-gate-23-november-2026)). The deliverable's file key is sealed to the client with ML-KEM-1024 and Shamir-split 2-of-3 across the arbiters, and no payout can ever name a third address. | The receipt proves the client's device signed for the sealed file, not that the work is good. Only Escrow D was run with `HavenEscrowV2`. The two-name payment rule comes from the author's earlier project Meter ([Credits](#credits)). |
| **Clarity, UX and documentation (15%)** | [Demo video (2:37)](https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view); [Judge it in 5 minutes](#judge-it-in-5-minutes); `/record` replays every scene with plain verdicts; [`docs/AUDIT.md`](docs/AUDIT.md), [`THREAT_MODEL.md`](THREAT_MODEL.md), [Where each attack or failure stops](#where-each-attack-or-failure-stops), [Known limits](#known-limits). | The video is a motion-graphics explainer with synthetic narration; since 30 November 2026 it also includes an unedited recording of the live site, `/record` (Verify all passing, then the V2 receipt check), with waits trimmed and labelled. Diana's explorer cannot verify Solidity source, so jurors match bytecode through `forge test` and `foundry.toml` settings. |

### Track requirements

Built for **Build Before Q-Day** (`https://build.qorechain.io/`), category bounty **Post-Quantum dApp** ("Build an EVM dApp whose sensitive actions receive post-quantum protection"; example projects include *escrow*). Submission deadline: **2 December 2026 at 23:59 UTC**. Every requirement from the Prizes page is mapped below with its honest limit.

| Requirement (exact hackathon wording) | Where Haven Escrow proves it | Honest limit |
| --- | --- | --- |
| **Scoped EVM window** | Create, fund, deliver, release, dispute, resolve, and the classical-key rehearsal each ran inside a scoped EVM window aimed at one contract (or `[A, B]` for funding). `EscrowFactory.create` runs inside a window scoped to `[factory]`. | Deploying `EscrowFactory` itself used an unscoped window because a scoped window cannot create a contract from an EOA. The account's ML-DSA-87 key opens windows; the contract does not. |
| **`pqcVerify`** | `deliver`, `release`, `dispute`, and `cancel` call `PqAuth.authorize`; `resolve` calls `PqQuorum` — both call `pqcVerify` (`0x…0a01`). Constructor calls `pqcKeyStatus` (`0x…0a02`) for all five parties. | The precompile calls live in vendored `haven-pq-kit` v0.1.0 rather than inlined in `HavenEscrow.sol`. `EscrowFactory` runtime code embeds the escrow initcode containing both addresses. |
| **Two-stage QCAI audit** | `HavenEscrow`: both PDFs are committed at `docs/audit/stage-1-2026-11-21.pdf` and `docs/audit/stage-2-2026-11-21.pdf`, with all 12 findings mapped below and in `docs/AUDIT.md`. `HavenEscrowV2`: Stage 1 at `docs/audit/v2-stage-1-2026-11-24.pdf` and Stage 2 at `docs/audit/v2-stage-2-2026-11-28.pdf`, all 12 findings mapped in `docs/AUDIT.md`. | The two `HavenEscrow` PDFs and V2 Stage 1 score 35/100 on the Ethereum (EVM/Solidity) setting. The 12 `HavenEscrow` findings are false positives (8 name functions not in `src/`, 4 name categories). The 6 V2 findings cite `withdraw`, `setFee`, `calculateFee`, `transfer`, `deposit`, `getBalances`, none of which is a function in the paste; `transfer()` is answered by `_pay`'s return check and regression tests. **V2 Stage 2 (28 November 2026) scores 78/100 on the same, unchanged source:** its 6 findings name real functions (`_pay`, `acknowledge`, `_settle`, `fund`, `held`), and each is answered in `docs/AUDIT.md` with no code change. `npm run audit:check` re-checks all 18. Quantum readiness is `"Not scored"` on this setting (expected per FAQ). |
| **Foundry or Hardhat tests** | `forge test` runs 111 Foundry tests (it prints 100: each invariant suite, 6 + 7 invariants, counts as one test) across unit, fuzz (256 runs), invariant (64 runs, 2,560 calls), factory, hostile-token, and byte-vector suites (47 of them for `HavenEscrowV2`, run against a copy of Courier's `DeliveryReceipts`); `npm run test:ts` adds 23 TypeScript tests and `apps/web` Vitest adds 46 web unit tests. | Foundry has no QoreChain precompiles, so tests use 4,627-byte keccak mock signatures. Live ML-DSA-87 signatures are proven on Diana testnet and re-checked by `npm run evidence` and `/record`. |
| **Public GitHub repository under MIT or Apache-2.0** | `https://github.com/datharnu/haven-escrow`, Apache-2.0 (`LICENSE`). | Explorer source verification is not available on Diana explorer; compiler settings are in `foundry.toml`. |
| **README and testnet addresses** | This single-file `README.md` contains all addresses, hashes, audit findings, and limits. | Testnet only (`qorechain-diana`, chain ID 9800); fUSD has no monetary value. |
| **Video of up to 3 minutes** | Shot list is ready in `docs/DEMO.md`; featured image is `docs/featured.png`. | [Demo video](https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view) (2:37). Motion-graphics explainer built from the recorded evidence, with synthetic narration (ElevenLabs), plus an unedited, labelled recording of the live `/record` page (added 30 November 2026). |
| **Built during the event & open-source credits** | First commit `6343063` on 20 November 2026; all kits, libraries and design references are credited in [Credits](#credits). | Shares the two-name immutable-line design shape from the author's earlier project Meter; all contracts here were written fresh for QoreChain. |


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

**Shared deployer.** `spike` (`qor143f0ghn8slqguwez73087dvq8lqnuuukqdu9fl`) deploys and relays for all four Haven entries (Courier, Haven Escrow, Haven Ledger, Steward). Project-page badges proven by its transactions do not by themselves mean this project uses that feature; `docs/kits.md` and this README say what this project uses.

---

## What works today

### Observed

- **Deploy and four end-to-end scenes on `qorechain-diana` (20 November 2026):** `EscrowFactory`, Escrow A (two milestones, 1-day review), Escrow B (one milestone, 120-second review), normal release, relayer-submitted delivery, five classical-key refusals, one-arbiter refusal, two-arbiter 70/30 split, early `autoRelease` refusal, and real-wait `autoRelease` payout.
- **Practice escrow on `qorechain-diana` (21 November 2026):** Escrow `0xb0d8Da3B7979120E6877016810D39a792a3Bdf90` created, funded, receipted on `DeliveryReceipts`, delivered, and tested against a zero-signature release (reverted) and classical open (refused before broadcast).
- **Courier carry and escrow payout on `qorechain-diana` (21 November 2026):** Escrow `0x14312980702C0e2c9b85f3478ba9396e59054706` — Courier sealed one file in the browser, the client opened it and recorded the receipt on `DeliveryReceipts`, the freelancer delivered the matching commitment, the page verified `receipt()`, and the client released 100,000 fUSD base units to the stored freelancer.
- **Silent-panel timeout (`resolveTimeout`) on `qorechain-diana` (23 November 2026):** Escrow C (`0xB4410fcC2348212e22c10c1ed302f17225F6F49b`, 0.1 fUSD, 60-second `arbiterTimeout`, 5000 bps default split) — delivered, disputed with client's ML-DSA-87 signature, early `resolveTimeout(0)` refused `TooEarly`, then after a real 60-second wait `resolveTimeout(0)` paid `+50,000` fUSD base units to the client and `+50,000` to the freelancer (Escrow C balance `0`).
- **Client's receipt decides a silent panel (`HavenEscrowV2`) on `qorechain-diana` (23 November 2026):** Escrow D (`0x5f355a9fefc20D13FA99588a70Aa0de635C669da`, 0.1 fUSD, 180-second `arbiterTimeout`, `defaultSplitBps` 5000, `receivedSplitBps` 10000) — `acknowledge` with no receipt refused `NoReceipt`; a receipt naming the client but signed by Courier's Carol refused `SignatureInvalid` by `DeliveryReceipts`; the client's device recorded its receipt over the commitment, then disputed and went silent; early `resolveTimeout` refused `TooEarly`; Carol's own receipt and the client's ciphertext-only receipt both refused `NoReceipt`; the client's receipt was recorded while `Disputed`; after the timeout, `resolveTimeout` paid `+100,000` fUSD base units to the freelancer and `0` to the client.
- **Automated evidence verification:** `npm run evidence` printed **134 passed, 0 failed** on 23 November 2026 after Scene 6 (130 recorded hashes plus 4 `HavenEscrowV2` state checks; 98 passed earlier that day; 79 passed on 21 November 2026; 68 passed on 20 November 2026).
- **Live browser verification:** Opened `https://havenesc.vercel.app/record` on 21 November 2026 at 390px and 1440px; **Verify all** verified both ML-DSA-87 signatures on the two-arbiter step, matched 700,000 to freelancer and 300,000 to client, with 0 horizontal overflow and 0 RPC errors.
- **Cryptography and CI checks:** `npm run cbom:check` passed locally on 21 November 2026 (catching the `ecrecover` fixture). GitHub Actions workflow `.github/workflows/test.yml` went green on 21 November 2026 (run `44886746463`, contract + cryptography job); all 39 web unit tests, TypeScript checks, and production build pass locally.

### Built, not observed

- **CI web smoke job:** Added to `.github/workflows/test.yml` after green run `44886746463`; verified locally via `npm run smoke` and `next build`.
- **Escrow B deliverable manifest in the browser UI:** Verified by unit test, not displayed on the timeout scene in `/record`.

### Deliberately absent

- **Mainnet deployment:** `pqcVerify` and `pqcKeyStatus` are on Diana testnet only, not QoreChain mainnet.
- **Admin, owner, fee, or upgrade role:** Excluded by design so no third party can alter terms or redirect funds.
- **On-chain deliverable storage:** Only the commitment hash is stored on chain; ciphertext and sealed envelopes stay off chain.
- **Automated DEX swap for funding:** Pool 2 quoted 178,034 fUSD base units for 6 QOR (below the 3,100,000 needed), so `scripts/fund-client.ts` refuses to swap and uses faucet `MsgConvertCoin` instead.
- **Bytecode-vs-source check in the browser UI:** The **No third name** panel inspects state-changing ABI functions and recorded fUSD transfers; bytecode equivalence is covered by `forge test` and the audit mapping.

---

## Known limits

- **Two colluding arbiters (biggest product risk):** Any two of the three arbiters can sign any split from 0 to 10000 bps and can combine their two Shamir shares to decrypt the deliverable. The contract does not judge whether their split is fair.
- **Testnet-only PQC precompiles (biggest dependency risk):** `pqcVerify` (`0x…0a01`) and `pqcKeyStatus` (`0x…0a02`) exist only on `qorechain-diana` today; moving to mainnet depends on QoreChain enabling those precompiles on mainnet.
- **Testnet RPC availability:** Browser signature checks on `/record` read directly from `https://evm-testnet.qore.host`. If the RPC is down, the page reports `"Could not reach the testnet"` and never fakes a pass.
- **Browser verification scope:** The two steps refused before broadcast have no on-chain hash to read; `autoRelease` has no signature to check; Scene 2 `cancel` reverts `WrongStatus` before checking the signature; `/record` covers only the recorded transactions.
- **No off-chain key or file recovery:** If the ciphertext, AES file key, or arbiter Shamir shares are lost off chain, the contract cannot reconstruct them.
- **Public deal metadata:** Party addresses, milestone amounts, review/arbiter deadlines, and deliverable commitment hashes are public on chain.
- **Demo review timing vs. production:** Escrow B used a 120-second review period so Scene 4 could wait in real time without warping timestamps; real jobs should use long review windows (e.g., 14 days).
- **Only `HavenEscrowV2` reads `DeliveryReceipts`:** Escrows A, B, C, the practice escrow, and the Courier-carry escrow are `HavenEscrow`; in the Courier carry the browser read `receipt()` before release. `HavenEscrowV2` reads it on chain, and only to decide what a silent arbiter panel pays. The receipt proves the client's device signed for the sealed file, not that the work is good; a client who never signs one gets `HavenEscrow`'s default split from a silent panel; and the receipt must be recorded before anyone calls `resolveTimeout` ([details](#delivery-receipt-gate-havenescrowv2)). Only Escrow D was run on testnet with it.
- **`HavenEscrowV2` trusts Courier's `DeliveryReceipts` code:** The factory fixes one `DeliveryReceipts` address for every escrow it creates. That contract has no owner or upgrade path, and the deploy script refuses to run unless its code hash matches Courier's build, but a bug in it would affect the gate.
- **No explorer source verification:** Diana's explorer does not support verified Solidity source yet; compiler settings (`0.8.28`, optimizer 200 runs, `via_ir`) are in `foundry.toml`.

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
npm run audit:check    # every QCAI finding re-checked against src/

# Live testnet hash verification (no keys required)
npm run evidence

# Local web app (http://localhost:3020 — replay + browser verify + practice desk)
npm ci --prefix apps/web   # once: the web app has its own dependencies
npm run web
```

Web app checks:

```bash
cd apps/web
npm ci
npm run typecheck
npm run test:unit         # 46 unit tests (vectors, Courier carry, recorded RPC replies, receipt gate, attack bench)
npm run build             # production Next.js build
npm run smoke             # Playwright smoke at 390px and 1440px (set HAVEN_LIVE_VERIFY=1 for live RPC)
```

Live transaction scripts (`npm run deploy`, `npm run fund-client`, `npm run scene:1`, `npm run rehearse`, `npm run scene:3`, `npm run scene:4`, `npm run scene:5`, `npm run deploy:v2`, `npm run scene:6`) read private keys from `~/.haven/<name>.env` (mode `0600`, never committed) and throw `already ran` once their report in `deployments/` has `ok: true`. The two `HavenEscrowV2` scripts only read the chain and print a plan with per-account costs unless they are given `--broadcast`.

---

## Repository map

| Path | Responsibility |
| --- | --- |
| `src/HavenEscrow.sol` | Milestone escrow contract: immutable parties, one ERC-20 token, up to 8 milestones, `PqAuth` / `PqQuorum` checks |
| `src/EscrowFactory.sol` | Deploys fresh `HavenEscrow` instances (`new`, no clones) inside a scoped EVM window |
| `src/EscrowArgs.sol` | Action names and argument hashes every signature binds |
| `src/HavenEscrowV2.sol` | `HavenEscrow` plus the client's delivery receipt (`acknowledge`, `receivedAt`, `receivedSplitBps`, reads `DeliveryReceipts`) |
| `src/EscrowFactoryV2.sol` | Deploys `HavenEscrowV2` with one `DeliveryReceipts` address fixed in the factory |
| `src/IDeliveryReceipts.sol` | The one `DeliveryReceipts` read the gate makes |
| `src/ts/receipt-gate.ts` | Courier receipt encoding and signing over the commitment, `acknowledge` parts, V2 ABIs |
| `test/courier/DeliveryReceipts.sol` | Test copy of Courier's `DeliveryReceipts`, run against the mock precompiles |
| `src/spike/SpikeTarget.sol` | Precompile spike contract (not a party to any escrow) |
| `src/ts/escrow.ts` | TypeScript ML-DSA-87 signer for deliver, release, dispute, cancel, and resolve |
| `src/ts/deliverable.ts` | Client-side AES-256-GCM encryption, ML-KEM-1024 QoreSeal, and 2-of-3 Shamir key splitting |
| `lib/haven-pq-kit/` | Vendored `haven-pq-kit` v0.1.0 (`PqAuth`, `PqQuorum`, precompile wrappers) |
| `test/` | Foundry unit, fuzz, invariant, factory, hostile-token, and byte-vector tests (111 tests: 64 for `HavenEscrow`, 47 for `HavenEscrowV2`; `forge test` prints 100 because it counts each invariant suite (6 invariants for `HavenEscrow`, 7 for `HavenEscrowV2`) as one test) |
| `test/ts/` | Vitest suite for TypeScript signing, deliverables, and web ABI sync |
| `apps/web/` | Next.js 16 app: `/` (rule & refusals), `/record` (four-scene replay & live browser PQC verifier), `/practice` (browser identities & Courier carry) |
| `scripts/` | Deploy, six testnet scenes, `deploy-v2.ts` and `scene-6-receipt-gate.ts` (plan unless `--broadcast`), `evidence.ts` (134 checks: 130 recorded hashes plus 4 `HavenEscrowV2` state checks), `cbom.ts` (QoreScan + `ecrecover` check), `audit-names.ts` (QCAI findings vs. source), and `vectors.ts` |
| `deployments/` | Recorded testnet hashes, deliverables (ciphertext + sealed envelopes, no file keys), practice, Courier carry, Scene 5 `resolveTimeout`, and `HavenEscrowV2` (`escrow-v2.json`, `scene-6-receipt-gate.json`) JSONs |
| `cards/` | Public ML-KEM-1024 cards for the client and three arbiters |
| `docs/audit/` | QCAI audit PDFs: `HavenEscrow` Stage 1 and Stage 2 (`stage-1-2026-11-21.pdf`, `stage-2-2026-11-21.pdf`), `HavenEscrowV2` Stage 1 and Stage 2 (`v2-stage-1-2026-11-24.pdf`, `v2-stage-2-2026-11-28.pdf`) |
| `vectors/escrow.json` | Signed-message byte vectors shared by TypeScript and `test/Vectors.t.sol` |

---

## Roadmap

1. **Done (23 November 2026):** [demo video](https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view) (2:37).
2. **Security:** Commission an external Solidity + post-quantum security audit before any real-value use.
3. **Mainnet:** Deploy `EscrowFactory` on QoreChain mainnet once `pqcVerify` and `pqcKeyStatus` are enabled on mainnet, with production review defaults (14 days).

---

## Traction

No external users or customers yet; all runs are our own testnet proofs on `qorechain-diana` — pilot next.

---

## Built during the hackathon

Built during **Build Before Q-Day** (November 2026; deadline 2 December 2026 at 23:59 UTC). First commit: `6343063` on **20 November 2026** (`Add the Apache-2.0 license.`). Licence: **Apache-2.0** (`LICENSE`).

Open-source libraries, kits and design references are credited in [Credits](#credits).

---

## Credits

Built from the repository's dependency files: `package.json`, `apps/web/package.json` (versions as resolved in each `package-lock.json`) and `git submodule status`. Licences are taken from each package's own `package.json`. Transitive dependencies are not listed.

**QoreChain kits and network packages**
- `@qorechain/sdk` 0.14.0 (Apache-2.0), root and web app
- `@qorechain/evm` 0.14.0 (Apache-2.0), root and web app
- `@qorechain/pqc` 0.2.3 (Apache-2.0), root and web app
- `@qorechain/qoreseal` 0.1.0 (Apache-2.0), root and web app
- `@qorechain/qoresign` 0.1.0 (Apache-2.0), root and web app
- `@qorechain/mcp` 0.1.1 (Apache-2.0), used by `npm run evidence`
- `@qorechain/qorescan` 0.1.0 (Apache-2.0, dev), used by `npm run cbom:check`
- `@qorechain/qorex-types` 0.1.0 and `@qorechain/wallet-adapter` 0.6.0 (Apache-2.0), web app (`/practice`)
- viem 2.47.6 (MIT), root and web app
- `@cosmjs/stargate` 0.39.0 (Apache-2.0); `cosmjs-types` 0.9.0 (Apache-2.0), web app

**Post-quantum and crypto libraries**
- `haven-pq-kit` v0.1.0 (Apache-2.0): git submodule `lib/haven-pq-kit` at commit `9fe7ac289f512e39bce6a2d5e31baeb98195519c`, and the npm dependency `github:datharnu/haven-pq-kit#v0.1.0` ([repository](https://github.com/datharnu/haven-pq-kit)). Its `PqAuth` / `PqQuorum` authorization interface follows the public design of [`qore-pq-kit`](https://github.com/Adityaakr/qore-pq-kit) by Adityaakr, Apache-2.0; the implementation was written for Haven.
- `@noble/ciphers` 2.4.0 and `@noble/hashes` 2.4.0 (MIT), root and web app
- `shamir-secret-sharing` 0.0.4 (Apache-2.0), root and web app

**Contracts toolchain**
- Foundry (`forge`), Solidity 0.8.28 (`foundry.toml`: optimizer 200 runs, `via_ir`)
- `forge-std` v1.17.0 (MIT OR Apache-2.0): git submodule `lib/forge-std` at commit `f3dae6e6ee381f25eb6a246f7da9b85c91a68219` ([repository](https://github.com/foundry-rs/forge-std))

**Web app frameworks and UI** (`apps/web`)
- Next.js (`next`) 16.4.6 (MIT), React and React DOM 19.1.1 (MIT)
- Tailwind CSS 4.1.17 and `@tailwindcss/postcss` 4.1.17 (MIT, dev)
- Fonts: `@fontsource/familjen-grotesk`, `@fontsource/fragment-mono`, `@fontsource/newsreader` 5.3.0 (OFL-1.1)

**Testing and tooling**
- TypeScript 5.6.3 (Apache-2.0), `tsx` 4.19.4 (MIT), `@types/node` 22.19.1 (MIT)
- Vitest 3.2.4 (MIT), root and web app
- `@playwright/test` 1.65.1 (Apache-2.0), `@types/react` 19.1.16 and `@types/react-dom` 19.1.9 (MIT), dev dependencies of `apps/web`

**Design references and prior work**
- **Meter:** the rule shape ("a stored payment line with no other recipient") comes from the author's earlier project [Meter](https://github.com/datharnu/Meter); all contracts here were written fresh for QoreChain.
- **Courier (Haven family):** `HavenEscrowV2` reads Courier's deployed `DeliveryReceipts`; its tests run against a copy in `test/courier/DeliveryReceipts.sol`, and `apps/web/vendor/courier/` holds copied Courier receipt and file code for the carry flow. Courier carried the file for escrow `0x14312980702C0e2c9b85f3478ba9396e59054706`. Steward does not call this escrow.
- Demo video (not in this repository): built in Remotion; narration by an ElevenLabs synthetic voice; background track "Vastness" from Mixkit (see [AI disclosure](#ai-disclosure)).

---

## AI disclosure

AI coding assistants were used under human direction to write code, tests, web UI, and documentation (commits `4d66bf5`, `a55c534`, and `8fda522` on 21 November 2026 were written in Cursor with Grok 4.7; earlier commits `6343063`–`7280e84` do not record a specific model; later merge resolution and README restructuring used Antigravity).

The demo video (23 November 2026) was built in Remotion with Claude Code (Claude Opus 5.5) from this README's recorded evidence, and the human reviewed and approved every script. Its narration is a synthetic ElevenLabs voice; the background track is Mixkit's "Vastness". The 30 November 2026 cut adds a live-site recording of `/record` (Verify all passing, then the V2 receipt check), captured in headless Chromium and labelled "Live site · recorded 30 Nov 2026 · unedited".

The delivery receipt gate (`HavenEscrowV2`, its tests and scripts, and the `/record` panel) and the audience copy were drafted with Claude Code under human direction on 23 November 2026.

**Decisions made explicitly by the human:**
- The single invariant: funds leave only to the two named parties, requiring a fresh ML-DSA-87 signature or an accepted timeout.
- Keeping status-before-signature checks (`WrongStatus` on cancelling a delivered milestone) instead of reordering to chase `SignatureInvalid`.
- Refusing to add fake functions (`withdraw`, `admin`, `setFee`) to inflate the 35/100 QCAI score.
- Refusing an unfavorable Pool 2 swap and converting faucet fUSD via `MsgConvertCoin` instead.
- Locking finished scene scripts against re-runs (`already ran`) and deploying/confirming `https://havenesc.vercel.app` on Vercel.

---

## Evidence: testnet addresses

Network: `qorechain-diana` (EVM chain ID `9800`). Explorer: `https://explore.qore.network` (press **Testnet** once). Clickable links for the key addresses and transactions: [Proof table](#proof-table).

| Role / Contract | Address |
| --- | --- |
| `EscrowFactory` | `0xf30bfc219987E60e849D5cF9e7351b7380eEc09B` |
| Escrow A (two milestones, 1-day review) | `0xE22ff1Cd5d4B9a496C68FeD4946f2cE1dd8954Bd` |
| Escrow B (one milestone, 120-second review) | `0xffd1a9375Ab108Ebe0E439574b5e1D7aA050121A` |
| Escrow C (one milestone, 60-second arbiter timeout, 23 Nov 2026) | `0xB4410fcC2348212e22c10c1ed302f17225F6F49b` |
| Practice Escrow (21 Nov 2026) | `0xb0d8Da3B7979120E6877016810D39a792a3Bdf90` |
| Courier-Carry Escrow (21 Nov 2026) | `0x14312980702C0e2c9b85f3478ba9396e59054706` |
| `DeliveryReceipts` | `0x06b52afc4a151b0efa260e2adcdf2d477632cb56` |
| `EscrowFactoryV2` (23 Nov 2026) | `0x9b6b91f20C6Fbb198d2c84000a7d5854c1F72856` |
| Escrow D (`HavenEscrowV2`, one milestone, 180-second arbiter timeout, 23 Nov 2026) | `0x5f355a9fefc20D13FA99588a70Aa0de635C669da` |
| Courier's Carol (signs the refused receipts in Scene 6, not a party) | `0x5F704d258733e4CC8a776ec8306144C84F1eBaCf` |
| fUSD (ERC-20, 6 decimals, testnet token) | `0x97143B771D34ddb9130b807b135Ae675A5a963CA` |
| Client (Scenes 1–4) | `qor1hygl6sluskpxj373uyggfev5lzuage4l69zv9q` / `0xB911fD43FC85826947d1E11084e594f8b9D466bf` |
| Freelancer (Scenes 1–4) | `qor1f5x5jggqyg8e05rlaf5xztlwwrlsxamy9j2pxw` / `0x4D0D492100220F97d07fEa68612fee70ff037764` |
| Arbiter 1 | `qor12kfhuvhykw7k9fyukaexldjw07d2m9zuu9un4v` / `0x55937e32E4B3Bd62a49CB7726fB64E7f9AAd945C` |
| Arbiter 2 | `qor1qranaxl35r95mue9qyqqffvhytcvdgjg5agc9e` / `0x00fb3E9Bf1A0cb4DF325010004a59722f0c6a248` |
| Arbiter 3 | `qor1lq0x9xwwcnsv79hat5q56ycg8hhvvyr9ymya83` / `0xf81E6299CeC4E0Cf16Fd5D014D13083DeEc61065` |
| Spike (deployer & relayer, not a party) | `qor143f0ghn8slqguwez73087dvq8lqnuuukqdu9fl` / `0xaC52f45E6787c08E3B22f45e7f35803Fc13e7396` |
| `SpikeTarget` (precompile spike, not an escrow) | `0xe11fe2bb1ad13ab116e0d362b218ef1b2330b1a7` |
| PQC precompiles | `pqcVerify` `0x0000000000000000000000000000000000000a01`, `pqcKeyStatus` `0x0000000000000000000000000000000000000a02` |

Arbiters are stored in strictly ascending address order: Arbiter 2, Arbiter 1, Arbiter 3. Public ML-KEM-1024 cards for the client and three arbiters are in `cards/`.

---

## Evidence: deploy, fund, and four scenes (20 November 2026)

**Plain-sentence summary of key outcomes:**
- On Escrow A milestone 0, the named freelancer received **1,000,000 fUSD base units** (1.000000 fUSD) after client release; Spike (a non-party relayer) then submitted the freelancer's signed delivery for milestone 1.
- Across five classical-key attacks on Escrow A milestone 1, the client's own secp256k1 key moved **0 fUSD base units**; Escrow A's balance remained unchanged at **1,000,000 fUSD base units**.
- On Escrow A milestone 1 dispute, one arbiter was refused (`TooFew`), and two of three arbiters split the milestone 7000 bps: **700,000 fUSD base units** to the freelancer and **300,000 fUSD base units** to the client.
- On Escrow B (120-second review), an early `autoRelease` reverted `TooEarly`; after a real wait past the chain timestamp boundary, `autoRelease` paid **1,000,000 fUSD base units** to the freelancer with no new signature.

### Deploy and fund

Escrow A terms: amounts `1,000,000` and `1,000,000` base units, review `86,400` s, arbiter timeout `259,200` s, `defaultSplitBps` `5000`. Escrow B terms: one milestone of `1,000,000` base units, review `120` s, same timeout and split.

| Step | Hash | Note |
| --- | --- | --- |
| Deploy `EscrowFactory` | `0x3a8fed59201dac842c9c05cae11d72d59d27c8da108964f5206f58b975cac309` | Unscoped window; gas used `2,624,556`; fee `295,263 uqor` (budget `354,316`, cap `5,000,000`) |
| Create Escrow A | `0x9b7288add82823a392fc667819f33a54ff348b8e0df37bfeeef7468c642fab80` | Scoped window `[factory]` |
| Create Escrow B | `0xf4ac289cd80be0c2ac48818b39fddb4eb1118c9ae9bbc805e9111064b99badc2` | Scoped window `[factory]`, 120 s review |
| Convert faucet fUSD (`MsgConvertCoin`) | `9270876CBEF1759C772B7DA3E77C3D5915F6FF6178A68435D5AFFB067C59FBFF` | `2,000,000` base units to A, `1,000,000` to B; no pool swap |
| Fund Escrow A | `0x3030d499ae0f75dd9d22d5aacb1a0dce8540f4c01b92f952a12c7bb7a942cb16` | Scoped window `[A, B]` |
| Fund Escrow B | `0xcdc73b477528d302b38c30830c8e4a35235f174d08eb0b09c195a72481be3929` | Scoped window `[A, B]` |

### Scene 1 — normal release and relayer delivery

| Step | Hash | Result |
| --- | --- | --- |
| Deliver Escrow A milestone 0 | `0xd161906d3089aa0590d8bf031852abf611c103f8ccd6d30403e95a192971d9be` | Milestone 0 `Delivered`; ciphertext in `deployments/deliverables/` (no file key) |
| Release Escrow A milestone 0 | `0x2ef9eac1ad5f785e5ac8f984445b8a19977a01e6482ee1032d176cd4bbf1898a` | `1,000,000` base units to named freelancer |
| Spike submits deliver Escrow A milestone 1 | `0xfaaf878f74237747f26e6994bd45db51ac457f74b0709ca313e15c98fde4a978` | Accepted freelancer's ML-DSA-87 signature from non-party relayer |

### Scene 2 — classical secp256k1 key rehearsal

| Attempt | Hash | Result |
| --- | --- | --- |
| `release(1)` with no open EVM window | *(none — refused before broadcast)* | Node refused: no open EVM authorisation window |
| Classical `MsgOpenEVMWindow` | *(none — refused before broadcast)* | Refused with `code 20` (`hybrid PQC signature required`) |
| `release(1)` with junk signature (inside open window) | `0x23d8d74315ded0ce5aa1cd19c820ffecfaa164bf1bd3ca32f08b2be81699fd9b` | Reverted `SignatureInvalid`; balance unchanged at `1,000,000` |
| `release(1)` replaying milestone-0 ML-DSA signature | `0xed3dcf05267a9ecddb4316fb615c5509e3f3e5df879f00d9e3320be389fd75d9` | Reverted `SignatureInvalid`; balance unchanged at `1,000,000` |
| `cancel(1)` with junk signatures | `0x17fc1668ac8125d0cf5e05fee09875d4fc4578de656baba7ca3673cea86f3b8b` | Reverted `WrongStatus` (status checked before signature) |
| Made-up `release(uint256,address)` (`eth_call` only) | *(read-only call, not broadcast)* | Reverted — no recipient argument exists |

### Scene 3 — dispute and 2-of-3 arbiter split

One arbiter Shamir share was refused locally before any transaction; two shares opened the same plaintext hash locally.

| Step | Hash | Result |
| --- | --- | --- |
| Client disputes Escrow A milestone 1 | `0x7d1d63d40abce0ae8007f7277d262f146958e124a6b86ba173ad48510aa6f463` | Milestone 1 `Disputed` |
| One arbiter calls `resolve` | `0x4c3a8a79bb9bc95b0f29a7c2401917f160200f01df994478f36fb384785f5c42` | Reverted `TooFew` |
| Arbiter 3 submits `resolve(1, 7000)` signed by Arbiters 1 & 2 | `0xd1fd4cac9a1565ee665df65d9d5f239e98ec72ec8fc9d25df7ce8099f079a448` | Freelancer `+700,000`, client `+300,000` fUSD base units |

### Scene 4 — review timeout on Escrow B

| Step | Hash | Result |
| --- | --- | --- |
| Deliver Escrow B milestone 0 | `0x40735fcf9943cd77ff5bd24ab4541ef8f6f92b47107d0fb9e58b803825c8d37f` | Milestone 0 `Delivered` |
| `autoRelease(0)` during 120 s review | `0xd06ae211608d06ce12fa1810d21e946ce667067794569772e4c9ab7174507d87` | Reverted `TooEarly` (real time, no warp) |
| `autoRelease(0)` after chain timestamp passed review | `0xf542a066e48d104fabcde058661775ccb3d3c9c6b538d7b52d97f1bb991cd558` | `1,000,000` base units to freelancer; no new signature |

### Scene 5 — silent-panel timeout (`resolveTimeout`) on Escrow C (23 November 2026)

Escrow C (`0xB4410fcC2348212e22c10c1ed302f17225F6F49b`) held `100,000` fUSD base units with a `60`-second `arbiterTimeout` and `defaultSplitBps = 5000`. After delivery and a client-signed dispute, an early `resolveTimeout(0)` reverted `TooEarly`; after a real 60-second wait with no arbiter signatures, `resolveTimeout(0)` paid **50,000 fUSD base units** to the client and **50,000 fUSD base units** to the freelancer (Escrow C balance `0`). Full window open/close hashes are in `deployments/scene-5-resolve-timeout.json` and verified by `npm run evidence`.

| Step | Hash | Gas used | Result |
| --- | --- | ---: | --- |
| Create Escrow C | `0x4b782365613b534be9fbd224113e02c0121b2601f1a94d93f1edede990f9e7c7` | 1,908,062 | Scoped window `[factory]` |
| Convert `100,000` fUSD (`MsgConvertCoin`) | `AE519F943D68EC95786C58CA88548AA7CD893B42F5651C1E3547D32E9F9FAC6A` | — | Hybrid PQC (`pqc`) |
| Fund Escrow C | `0x628dd9b9d0e8ddd7d16645a2a38a584df91445b2b82b40453291206b48cf56aa` | 80,696 | Milestone 0 `Funded` |
| Deliver Escrow C milestone 0 (freelancer ML-DSA-87 sig) | `0x6b76bcdb7ce222b313eef4b1a062303c881ad2576d9f990e3ebb15869bb1dbd0` | 260,232 | Milestone 0 `Delivered` |
| Dispute Escrow C milestone 0 (client ML-DSA-87 sig) | `0x028aa968481243202945b4cf3fc43022948045eb2bf38582ba6b5c18a6354d04` | 234,726 | Milestone 0 `Disputed` |
| `resolveTimeout(0)` before 60 s `arbiterTimeout` | `0x7ab861cca1f79f2991f843eb93242383580933f9a7e7957662ec5b696d91407a` | — | Reverted `TooEarly` (real time, no warp) |
| `resolveTimeout(0)` after chain timestamp passed timeout | `0xfab97156407bc608077a8c2187f5159a094084e105834b91bdb9188ec34c78e6` | 100,445 | Client `+50,000`, freelancer `+50,000` fUSD base units (`Resolved`) |

---

## Evidence: practice escrow and Courier carry (21 November 2026)

### Practice escrow (`0xb0d8Da3B7979120E6877016810D39a792a3Bdf90`)

Client `0x396D67CF527224aA27b7eb7A9e0173E725eeD036`, Freelancer `0x8c7b839B916554803b3356cE05233B36b73aC3FF`. Milestone 0 ended in status `2` (`Delivered`) holding `100,000` fUSD base units; commitment `0x4eae5484b465291504c20fc1f5c1dc524d9d9c695b557d764f52771992cf5955`. The classical open produced no hash. Courier did not carry this file.

| Step | Hash | Gas used | Result |
| --- | --- | ---: | --- |
| Create escrow | `0xbc084c344f1906b207ff5190a86e439ec97909ec8b2a6501f040a625e577a429` | 1,908,074 | Success (`0x1`) |
| Fund milestone 0 | `0xb403bcc39cff9d259d2340978a780e009e6b3476ef2cc448be17c314228f5eed` | 80,696 | Success (`0x1`) |
| Record receipt (`DeliveryReceipts`) | `0x261bd4952e68c0dbbedaf01ce2ef15b450303ccad54762d284422b986e8f8cc1` | 271,474 | Success (`0x1`) |
| Deliver commitment | `0x32d5407658ef3c5f730ceb18e246339d302b8a4484ca62700d7b0eb75bc19653` | 260,016 | Success (`0x1`) |
| Zero-signature release | `0x4d3bb19b12cee0f3c4deb1f000835901e7e53fc4ba72265805b81d1e3cec24da` | 750,000 | Reverted (`0x0`) |

### Courier carry and release (`0x14312980702C0e2c9b85f3478ba9396e59054706`)

Recorded `2026-11-21T20:56:17Z`. Courier sealed one file in the browser; the client opened it and signed the receipt; `DeliveryReceipts` recorded ciphertext hash `0x7d0cf82a1ba8b2bddbf7b4c2f2cd356c877771494be8ac2181c1cd758fb05b74` (conversation `0x1bd78eaa07a0eb76689a6d8b968f85683bac73ec3e331d1e73cc39e1698e43c1`, counter `0`, `recordedAt` `1795294577`); the freelancer delivered matching commitment `0x007b3887729d4f5609def6085641381946c8d1bb5d6719e3a1c5dbd2aec05689`; the client released **100,000 fUSD base units** to the stored freelancer `0x8c7b839B916554803b3356cE05233B36b73aC3FF` (status `3`, `Released`).

| Step | Hash | PQ status tier |
| --- | --- | --- |
| Create escrow | `0xa657aa638fcb31cfa54cadf19d59da5619241cccd7a20fc4fee762c697a8aa16` | `classical` |
| Convert `100,000` fUSD base units | `0F36FECEFFA1637D4559F6C26F04F89B7543221DC922912D6FA810FB30BB9D52` | `pqc` |
| Fund escrow | `0x1bf8055d76fa8e1058a359ab8b7118e2128ae95f8fcb37e4405348a1804a3799` | `classical` |
| Record receipt (`DeliveryReceipts`) | `0x95a37e72f573830a73e491de42d0f7da7ad33713c80ed35d8626103c90391452` | `classical` |
| Deliver commitment | `0xe98f67c12f88e65c389ac66064a83696ed6cbe0d73da28bea3c7b25779dd4895` | `classical` |
| Release `100,000` fUSD to stored freelancer | `0x602ed45cda12d5c36e89e4f559e6e3ef754e2d50015a3e4eee68ab81c57e22d8` | `classical` |

---

## Evidence: delivery receipt gate (23 November 2026)

**Plain-sentence summary:** on Escrow D (`HavenEscrowV2`), the client's device signed a Courier receipt over the milestone commitment, then the client disputed and went silent, and no arbiter signed. Receipts from another key, over the bare ciphertext hash, or missing entirely were refused. Once the client's own receipt was recorded on the escrow, the silent-panel timeout paid **100,000 fUSD base units** to the freelancer and **0** to the client (`receivedSplitBps` 10000 instead of the 5000 default). Recorded by `npm run deploy:v2 -- --broadcast` and `npm run scene:6 -- --broadcast`; reports in `deployments/escrow-v2.json` and `deployments/scene-6-receipt-gate.json`, window open/close hashes included, all checked by `npm run evidence`.

| Item | Value |
| --- | --- |
| `EscrowFactoryV2` | `0x9b6b91f20C6Fbb198d2c84000a7d5854c1F72856` (fixes `DeliveryReceipts` `0x06B52aFc4A151B0eFa260E2AdcDf2D477632cb56`, code hash `0xcedfc1642c2ec50dc06b3b67975ebfbb6938204aa8a8774dba19769e9114391f`) |
| Escrow D (`HavenEscrowV2`) | `0x5f355a9fefc20D13FA99588a70Aa0de635C669da` |
| Terms | client `0xB911fD43FC85826947d1E11084e594f8b9D466bf`, freelancer `0x4D0D492100220F97d07fEa68612fee70ff037764`, one milestone of `100,000` fUSD base units, review `86,400` s, `arbiterTimeout` `180` s, `defaultSplitBps` `5000`, `receivedSplitBps` `10000`, deadline `1796042027` |
| Commitment (milestone 0) | `0xf958c9736e1b64e201c862a5501916afd805e00f4e15e3c9c13f7cf5af43d8bc`; manifest in `deployments/deliverables/` (ciphertext and sealed envelopes, no file key) |
| Courier conversation id | `0x2a25f74bd113776b726b8feca5ab78e3af545edb4ab33a888eb8a11f2dfa4f91` |
| Client receipt `recordedAt` / dispute `disputedAt` / escrow `receivedAt` | `1795437329` / `1795437332` / `1795437354` |
| Result | freelancer `+100,000`, client `+0` fUSD base units; milestone 0 `Resolved` |

| Step | Hash | Block | Gas used | Result |
| --- | --- | ---: | ---: | --- |
| Deploy `EscrowFactoryV2(DeliveryReceipts)` (spike) | `0x9209bcc2753154e902189df664f0173f40ce212c609202a92879ddc318242647` | 10,614,443 | 2,905,701 | Fee `326,892 uqor`; unscoped window |
| Create Escrow D (client) | `0x8d58f70225cae7881539290e2d9fb7472e3b54ba58787023d410037f82a5da86` | 10,614,456 | 2,096,662 | Fee `235,875 uqor`; scoped window `[factoryV2]` |
| Convert `100,000` fUSD to Escrow D (`MsgConvertCoin`) | `32C2AF26C83F0477B7939704468C03AE3C6F41CFB7D50208CAE6198EE07D611E` | — | — | Hybrid PQC (`pqc`) |
| Fund Escrow D (client) | `0x6c649a1399c40dc5d2a6b951950667f0bb8bfa5c40c03585659efdd041305d64` | 10,614,470 | 80,724 | Milestone 0 `Funded` |
| Spike relays the freelancer's `deliver(0)` (freelancer ML-DSA-87 sig) | `0x7325daabf81906f5776a192a41c19d72700e01a5b4b4e198249a412c047cb4fc` | 10,614,495 | 260,070 | Milestone 0 `Delivered` |
| `acknowledge(0)` with no receipt | `0xfa5768d5071ad284afea3aaace05ea9fc0ce311ee4317e71fc29d6c7ec9abd6c` | 10,614,497 | 750,000 | Reverted `NoReceipt` |
| Receipt naming the client, signed by Courier's Carol | `0xf5339018b71e1fb29d60d660fc47dea32eed5d90d81dd570031055342cb97962` | 10,614,506 | 750,000 | Reverted `SignatureInvalid` on `DeliveryReceipts` |
| Carol's own receipt over the commitment (counter 2) | `0x8e589551abafaeacd76e2cff0785020a083ccd17f82cd60cd917e1daf864daa3` | 10,614,508 | 271,510 | Stored under Carol's address |
| Client receipt over `keccak256(ciphertext)` only (counter 1) | `0xa495011e1d7cb224991ab7efb5be4719c46f1c516844e2ed90915c43f90edc4e` | 10,614,518 | 271,330 | Stored |
| Client receipt over the commitment, after opening the file (counter 0) | `0x9a12ffdc36fd681c3f27d74fc1e3b1e943634444480f068bef632011bc73197b` | 10,614,520 | 271,546 | Stored |
| Client disputes milestone 0, then goes silent (client ML-DSA-87 sig) | `0x2de46e4f033457928a538e4c5e59ceff7c1de6533781c728e15e53aa452b13d4` | 10,614,522 | 234,768 | Milestone 0 `Disputed` |
| `resolveTimeout(0)` before the 180-second arbiter timeout | `0x710315bcb0b9620bed341fa6a46802f52f44e6d5a88edc8d02c9f17c7185fe4b` | 10,614,532 | 750,000 | Reverted `TooEarly` |
| `acknowledge(0)` with Carol's receipt (counter 2) | `0x455743ae0c08b4adb932fb80c6013d057fe1d9e32726e30419ea1ff9b5ae6e89` | 10,614,534 | 750,000 | Reverted `NoReceipt` |
| `acknowledge(0)` with the ciphertext-only receipt (counter 1) | `0x8ce3374a8f3b7311ec2f43a22b06daf9f86c76445bad6e483f07fd02d71a8227` | 10,614,536 | 750,000 | Reverted `NoReceipt` |
| `acknowledge(0)` with the client's receipt (counter 0), while `Disputed` (spike, no role) | `0xd797ce77247c9236583cdee24fc09402cb609118dd6c51a9b7395d10c0d1ffce` | 10,614,537 | 53,639 | `Received`; `receivedAt` `1795437354` |
| `resolveTimeout(0)` after the arbiter timeout, no arbiter signature (spike) | `0xd9c87de7ebc5c70a6b9d298b0f4b889d63f4b292182fc001963803fec5074d93` | 10,614,656 | 75,217 | `receivedSplitBps` 10000: freelancer `+100,000`, client `+0` (`Resolved`) |

Block numbers and gas were read from the EVM receipts on `https://evm-testnet.qore.host`; the reverted calls show `750,000` gas used against a `1,500,000` limit, as the earlier refusals did.

---

## Evidence: precompile spike results

Ran on 20 November 2026 against `SpikeTarget` (`0xe11fe2bb1ad13ab116e0d362b218ef1b2330b1a7`, not an escrow) at effective gas price `112,500,000,000 wei`.

| Spike | Hash | Gas used | Fee (uqor) | Outcome |
| --- | --- | ---: | ---: | --- |
| S1 Deploy `SpikeTarget` | `0xac057fd48140b66e250f248bb0e4035820d8679e1629bdfd42f964cd333ee358` | 448,701 | 50,479 | Constructor verified `pqcKeyStatus` |
| S2 Relayed ML-DSA ping | `0x836195008261eacffef0b0ffc91dcb44271588178bb790ea649f65b28b60f8cd` | 242,549 | 27,287 | Freelancer submitted client's ML-DSA ping; count became 1 |
| S2 Replay of same ping | `0xd5634f54f8673f85fc30db6be66571e283c8e0c247ffaf3d293cfb87551830ac` | 750,000 | 84,375 | Reverted `SignatureInvalid` |
| S3 Contract creation inside scoped window | `0xa0021315f5db9a2fd875749e20412914563fbadc681ab3da3deada90716dc2e0` | 64,923 | 7,304 | Succeeded; validated `EscrowFactory.create` in `[factory]` window |
| S4 Classical key alone (no window / classical open) | *(none — refused before broadcast)* | — | — | Refused: no open window, then `code 20` (`hybrid PQC signature required`) |

---

## Evidence: two-stage QCAI audit findings

The `HavenEscrow` reports below ran on the same `src/HavenEscrow.sol` using the Ethereum (EVM/Solidity) setting (`Quantum readiness: Not scored`, expected per FAQ). No finding applied to the source, so no source edits were made between stages and the score remained `35/100`.

**Read the score with this:** all 12 findings are false positives. 8 name a function that does not exist in `src/` (`withdraw` four times, `setFee`, `calculateFee`, `deposit`, `getBalances`). The other 4 (all Stage 1) name a category rather than a function: "admin functions" (there is no owner or admin), "balance update functions" (none; Solidity `0.8.28` checked arithmetic, no `unchecked` block), "transfer functions" (the one external call, in `_pay`, checks its return value), and "batch processing functions" (none; at most 8 milestones). Each is mapped in the tables below and in `docs/AUDIT.md`.

One command re-checks all 12 against `src/`, the vendored `lib/haven-pq-kit/src/`, and the shipped ABI, with no chain and no keys:

```bash
npm run audit:check   # prints PASS/FAIL per finding; exits 1 if any cited function exists
```

On 23 November 2026 it printed `12 of 12 finding checks passed` and `8 of 8 name a function that does not exist`; since 24 November 2026 it also prints `6 of 6 V2 finding checks passed`. The same check runs inside `npm run test:ts` (`test/ts/audit-names.test.ts`), which also plants a `withdraw`, a `setFee`, and an `owner` in a fake source to prove the check catches them.

| Stage | PDF | Generated | Score | PDF risk level | Findings |
| --- | --- | --- | --- | --- | ---: |
| 1 | `docs/audit/stage-1-2026-11-21.pdf` | 21 November 2026, 09:04 | 35/100 | CRITICAL | 6 |
| 2 | `docs/audit/stage-2-2026-11-21.pdf` | 21 November 2026, 09:22 | 35/100 | HIGH | 6 |
| V2 stage 1 (`HavenEscrowV2` paste) | `docs/audit/v2-stage-1-2026-11-24.pdf` | 24 November 2026, 9:37:39 AM | 35/100 | CRITICAL | 6 |
| V2 stage 2 (same paste) | `docs/audit/v2-stage-2-2026-11-28.pdf` | 28 November 2026, 11:03:21 PM | 78/100 | HIGH | 6 |

### HavenEscrowV2 Stage 1 findings (24 November 2026)

The paste was `HavenEscrowV2.sol`, `EscrowFactoryV2.sol`, `IDeliveryReceipts.sol`, `EscrowArgs.sol`, and the kit's `PqAuth.sol`, `PqQuorum.sol`, and `IQorePQC.sol`, on the same setting. All six cite a function that is not in the paste. `npm run audit:check` re-checks them (`6 of 6 V2 finding checks passed`), and `test/ts/audit-names.test.ts` plants a `withdraw`, a `transfer()` function, and an unchecked token call to prove the check catches them.

| Finding | Severity | Location as printed | Result (full text in `docs/AUDIT.md`) |
| --- | --- | --- | --- |
| Reentrancy | CRITICAL | `HavenEscrowV2.sol:withdraw()` | False positive, plus regression tests. There is no `withdraw` in the seven pasted files or the V2 ABI. The only payout path is `_pay` (`src/HavenEscrowV2.sol:341`), which updates `paidToClient` or `paidToFreelancer` before the token call, and every state-changing function carries the `lock` modifier (`src/HavenEscrowV2.sol:111`), which reverts `Reentrancy`. Regression tests: `test_v2_reentrantToken_cannotPayTwice` (a token that calls `autoRelease(1)` during `autoRelease(0)`'s payout gets `Reentrancy`; milestone 1 stays unpaid until called normally) and `test_v2_reentrantToken_lockRunsBeforeAnyOtherCheck`, in `test/HostileToken.t.sol`. |
| Missing access control | CRITICAL | `HavenEscrowV2.sol:setFee()` | False positive. There is no `setFee`, no fee, and no owner, admin, or setter; every term, including `receivedSplitBps` and the `DeliveryReceipts` address, is an immutable set in the constructor. Permissionless functions (`fund`, `acknowledge`, `autoRelease`, `refund`, `resolveTimeout`, `sweep`) cannot choose a recipient or an amount. |
| Integer overflow | HIGH | `HavenEscrowV2.sol:calculateFee()` | False positive. There is no `calculateFee`. The only percentage is `amount * splitBps / 10000` in `_settle` (`src/HavenEscrowV2.sol:330`): `amount` is a `uint128`, and `splitBps` is at most 10000 (the constructor refuses `defaultSplitBps` or `receivedSplitBps` above 10000; `resolve` refuses a larger split), so the product fits easily, and Solidity `0.8.28` checks it anyway. `testFuzz_silentPanelSplit` covers any `uint128` amount with any pair of splits. |
| Unchecked external call return values | HIGH | `HavenEscrowV2.sol:transfer()` | No `transfer()` function exists, but the token transfer does: `_pay` (`src/HavenEscrowV2.sol:341`–`347`) calls `IERC20.transfer` and reverts `TransferFailed` if the call fails or returns data that is not `true`; empty return data (non-standard tokens) is accepted. Regression tests in `test/HostileToken.t.sol`: `test_v2_pay_revertsTransferFailed_whenTokenReturnsFalse`, `test_v2_pay_revertsTransferFailed_whenTokenReverts`, `test_v2_resolveTimeout_revertsTransferFailed_whenTokenReturnsFalse` (the receipt-split payout), and `test_v2_pay_acceptsTokenWithNoReturnData`. |
| Front-running | MEDIUM | `HavenEscrowV2.sol:deposit()` | False positive. There is no `deposit`. Tokens arrive by plain transfer, and `fund()` only marks milestones the balance covers, in order. `acknowledge` is open to anyone, but the result is the same whoever submits it, and it reads only stored values. Signed calls bind the escrow, signer, nonce, deadline, and arguments, so a relayer can submit or withhold them, not change them. |
| Unbounded loop | MEDIUM | `HavenEscrowV2.sol:getBalances()` | False positive. There is no `getBalances`. `fund`, `sweep`, and `held` loop over the milestones, which the constructor caps at `MAX_MILESTONES = 8` (`src/HavenEscrowV2.sol:55`, `:127`). `acknowledge` has no loop. |

### HavenEscrowV2 Stage 2 findings (28 November 2026)

Same seven files, same order, same "Ethereum (EVM/Solidity)" setting ([`v2-stage-2-2026-11-28.pdf`](docs/audit/v2-stage-2-2026-11-28.pdf)). The V2 source did not change between the two V2 stages (the 24 November commit added regression tests and docs only), so the rise from 35/100 to 78/100 is the auditor's own reading, not a fix. Unlike Stage 1, all six findings name functions that exist. Each was checked against the code; none needs a code change. The printed line numbers do not match the pasted file (`acknowledge` is at line 199, not 103), but the function names do.

| Finding | Severity | Location as printed | Result |
| --- | --- | --- | --- |
| Potential reentrancy | HIGH | `HavenEscrowV2.sol:297 (_pay function)` | Not exploitable. Every external function that pays is guarded by `lock` (`src/HavenEscrowV2.sol:111`); `_pay` (`:341`) adds to `paidToFreelancer` or `paidToClient`, and `_settle` (`:330`) sets `Resolved`, before the token call. `test/HostileToken.t.sol` re-enters from the token during `autoRelease` and `resolveTimeout` and gets `Reentrancy`. The suggestion to use `transfer()` is about sending ether; the escrow sends an ERC-20. |
| Missing access control | HIGH | `HavenEscrowV2.sol:103 (acknowledge function)` | By design. Anyone may call `acknowledge` (`:199`), but it changes state only if the parts hash to the commitment stored for this escrow and milestone and `DeliveryReceipts` holds a receipt signed by the client's registered ML-DSA-87 key; the caller chooses no recipient, amount or split. Covered by `test_acknowledge_refusesReceiptFromAnotherSigner`, `test_acknowledge_refusesMissingReceipt`, `test_acknowledge_refusesWrongHash`, and the `/attack` rows. |
| Potential overflow in split calculation | MEDIUM | `HavenEscrowV2.sol:284 (_settle function)` | False positive. Solidity 0.8.28 reverts on overflow; `amount` is a `uint128` and `splitBps` is at most 10000 (checked at creation, `:146`–`147`, and in `resolve`, `:266`), so `amount * splitBps` cannot overflow a `uint256`. `testFuzz_silentPanelSplit` fuzzes it. |
| Unchecked return value from token transfer | MEDIUM | `HavenEscrowV2.sol:297 (_pay function)` | False positive. `_pay` checks both the call and the returned bool and reverts `TransferFailed` (`:347`), as SafeERC20 does. `test_v2_pay_revertsTransferFailed_whenTokenReturnsFalse` and `test_v2_resolveTimeout_revertsTransferFailed_whenTokenReturnsFalse` cover it. |
| Front-running risk in milestone funding | LOW | `HavenEscrowV2.sol:130 (fund function)` | Not applicable. `fund()` (`:162`) takes no arguments and moves no one's tokens; it marks milestones `Funded` in order when the escrow's free balance covers them, with the same result whoever calls it. |
| Unbounded loop in held function | LOW | `HavenEscrowV2.sol:270 (held function)` | False positive. `held()` (`:320`) loops over the milestones, which the constructor caps at `MAX_MILESTONES = 8` (`:55`, `:127`). |

### HavenEscrow Stage 1 findings (all 6 false positives)

| Finding | Severity | Auditor location | Verification against `src/HavenEscrow.sol` |
| --- | --- | --- | --- |
| Reentrancy in `withdraw` | CRITICAL | `withdraw` | No `withdraw` exists. Only `_pay` makes an external call; `paidToClient`/`paidToFreelancer` updates first, and every state-changing function has the `lock` modifier (`Reentrancy`). |
| Missing access control on admin functions | HIGH | admin functions | No admin, owner, or upgrade role exists. Permissionless calls (`fund`, `autoRelease`, `refund`, `resolveTimeout`, `sweep`) cannot choose a recipient; signed actions verify ML-DSA-87 via `PqAuth`/`PqQuorum`. |
| Integer overflow in balance calculations | HIGH | balance update functions | Solidity `0.8.28` checked arithmetic reverts on overflow; `held` sums at most 8 milestones. |
| Unchecked external call return values | MEDIUM | transfer functions | `_pay` is the only external call; it reverts `TransferFailed` on failure or non-`true` return data. |
| Front-running in the withdrawal process | MEDIUM | `withdraw` | No withdrawal function exists; payouts require a bound ML-DSA-87 signature or a fixed creation-time timeout split. |
| Unbounded loop in batch operations | LOW | batch processing functions | No batch function exists; constructor caps milestones at `MAX_MILESTONES = 8`. |

### HavenEscrow Stage 2 findings (all 6 false positives)

| Finding | Severity | Auditor location | Verification against `src/HavenEscrow.sol` |
| --- | --- | --- | --- |
| Reentrancy in `withdraw` | CRITICAL | `withdraw` | Same as Stage 1: no `withdraw`; `_pay` runs under `lock` after accounting updates. |
| Missing access control on `setFee` | HIGH | `setFee` | No fee and no setter exist; all terms are immutable from the constructor. |
| Integer overflow in `calculateFee` | HIGH | `calculateFee` | No fee calculation exists; `_settle` computes `amount * splitBps / 10000` with `splitBps <= 10000` under Solidity `0.8.28`. |
| Unchecked ETH transfer return value | MEDIUM | `withdraw` | No ETH is transferred (ERC-20 only); `_pay` checks token return data and reverts `TransferFailed`. |
| Front-running in `deposit` | MEDIUM | `deposit` | No `deposit` function exists; `fund()` marks milestones covered by token balance in order and cannot choose a payee. |
| Unbounded loop in `getBalances` | LOW | `getBalances` | No `getBalances` function exists; `held` loops over at most 8 milestones. |

---

## Evidence: Foundry tests, fuzzing, and invariants

Solidity `0.8.28`, optimizer 200 runs, `via_ir`: **111 Foundry tests total**, **0 failures** on 24 November 2026 (64 for `HavenEscrow`: the 61 recorded in `.gas-snapshot` plus 3 hostile-token tests; 47 for `HavenEscrowV2`). Forge 1.9 prints the invariants of each invariant suite as one suite entry, so its summary line reads `100 tests passed`; each invariant is still listed as `[PASS]` above it.

- **52 unit, factory, and vector tests** (50 in `HavenEscrowTest`, 1 in `EscrowFactoryTest`, 1 in `VectorsTest`): covers creation validation (zero address, same party, party-as-arbiter, >8 milestones, unsorted arbiters, unregistered client/freelancer/arbiter), delivery, release, replay/wrong-escrow/wrong-milestone/expired-deadline refusals, cancellation, refund, sweep, 70/30 resolve, `resolveTimeout`, boundary-second timing, 5 stolen-classical-key tests (client, freelancer, and all 3 arbiters), and byte-for-byte TypeScript vector parity (`VectorsTest`).
- **3 fuzz tests (256 runs each):** `testFuzz_amounts`, `testFuzz_resolveSplit`, `testFuzz_timing`.
- **6 invariant tests (64 runs, depth 40, 2,560 calls each, 0 reverts):** `invariant_conservation`, `invariant_fundsOnlyReachParties`, `invariant_heldCovered`, `invariant_noDoublePayment`, `invariant_releaseNeedsPqOrTimeout`, `invariant_terminalIsFinal`.
- **Hostile-token regression tests (9, `test/HostileToken.t.sol`, added for the QCAI `transfer()` and reentrancy findings):** a token that returns `false` or reverts makes `autoRelease` and the receipt-split `resolveTimeout` revert `TransferFailed`; a token with no return data still pays; a token that calls back into the escrow during a payout gets `Reentrancy` and cannot pay a second milestone. Six for `HavenEscrowV2`, three for `HavenEscrow`.
- **`HavenEscrowV2` (41 more tests):** 30 unit tests in `test/HavenEscrowV2.t.sol` (review timing identical to `HavenEscrow` with or without a receipt; `acknowledge` while `Delivered` and while `Disputed`; a silent panel pays `receivedSplitBps` with the receipt, after a client's or a freelancer's dispute, and `defaultSplitBps` without it; `resolve` unaffected; no `acknowledge` after resolution; refusals for a missing receipt, a receipt over the wrong hash, receipts signed by the freelancer, an arbiter, or a stranger, a receipt naming the client but signed by another key, a wrong conversation or counter, parts that do not open the commitment, a receipt from another escrow, replay across milestones; one acknowledgement per milestone; no refund after delivery; cancel, sweep, release, and V1 unchanged), 4 fuzz tests (256 runs; two of them over any amount, both splits, and either disputing party), and 7 invariants (64 runs, 2,560 calls, 0 reverts: funds reach only the two parties, conservation, no double payment, a recorded receipt always points at the client's stored receipt over a commitment of this escrow and milestone, `autoRelease` only after `deliveredAt + reviewPeriod`, the silent-panel split follows the receipt, no refund after delivery).
- **Web unit tests (`apps/web`):** 46 tests across 11 Vitest files (vectors, recorded RPC replay, Courier carry, No Third Name ABI/transfer checks, practice steps, revert decoding, receipt-gate record and live check).

---

## Evidence: design decisions and cost breakdown

### Design decisions

| Decision | Why | Date |
| --- | --- | --- |
| 5000 bps `defaultSplitBps` if arbiters stay silent | A full refund or full payout would reward whichever party benefits from a silent panel; rounding remainder goes to the client | 20 Nov 2026 |
| Check milestone status before signature | A `Delivered` milestone cannot be cancelled; leaving `WrongStatus` in place is honest rather than reordering checks to force `SignatureInvalid` | 20 Nov 2026 |
| Deploy with `new`, no clone factory | `HavenEscrow` is `7,876` bytes and `EscrowFactory` is `11,922` bytes (both well under the `24,576` EIP-170 limit) | Measured at build |
| Zero-authority relayer | Spike deploys, funds accounts, and submits deliveries without being a party or arbiter | 20 Nov 2026 |
| No Pool 2 swap under 6 QOR | Pool 2 quoted `178,034` fUSD base units vs. `3,100,000` needed; faucet `MsgConvertCoin` was used instead | 20 Nov 2026 |
| 120 s demo review vs. 1-day product review | Short review on Escrow B lets judges observe real-time `TooEarly` → `autoRelease`; production escrows should use ~14 days | 20 Nov 2026 |

### Cost breakdown (measured on `qorechain-diana`)

Every EVM action on QoreChain requires opening and closing a hybrid-signed EVM window on the Cosmos lane plus EVM execution gas. Haven Escrow charges **0 protocol fee** (`drawFee` / `escrowFee` does not exist).

| Cost item | Measured value | Who pays |
| --- | ---: | --- |
| Native Cosmos tx fee (open window, close window, register, convert) | `180,000 uqor` (gas limit `1,200,000`) | Signing account |
| `EscrowFactory` deploy (one-time) | `2,624,556` gas · `295,263 uqor` (budget cap `5,000,000 uqor`) | Deployer |
| `EscrowFactory.create` (per escrow) | `1,908,074` gas · ~`214,659 uqor` + `360,000 uqor` open/close (cap `3,300,000 uqor`) | Client |
| `fund` (per funding call) | `80,696` gas · ~`9,079 uqor` + `360,000 uqor` open/close (cap `1,320,000 uqor`) | Client or any caller |
| `deliver` (per milestone) | `260,016` gas · ~`29,252 uqor` + `360,000 uqor` open/close | Freelancer or relayer |
| `release` (per milestone) | ~`290,557` gas · ~`32,688 uqor` + `360,000 uqor` open/close | Client or relayer |
| `DeliveryReceipts.record` (optional Courier carry; the client's receipt for `HavenEscrowV2`) | `271,474` gas · ~`30,541 uqor` + `360,000 uqor` open/close | Client |
| `EscrowFactoryV2` deploy (one-time) | `2,905,701` gas · `326,892 uqor` + `360,000 uqor` open/close | Deployer |
| `EscrowFactoryV2.create` (per `HavenEscrowV2`) | `2,096,662` gas · `235,875 uqor` + `360,000 uqor` open/close | Client |
| `acknowledge` (record the client's receipt) | `53,639` gas · `6,035 uqor` + window, or inside an existing one | Anyone |
| Window caps in scripts | Deploy `5,000,000 uqor` · Call `2,000,000 uqor` · Resolve `3,000,000 uqor` | Guardrail cap, not spent |

Gas price measured on 20–21 November 2026: `112,500,000,000 wei`.
