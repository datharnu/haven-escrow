# Haven Escrow — evidence

The long evidence behind the [README](../README.md): every recorded testnet hash, the precompile spike, the full QCAI finding tables, the Foundry test lists, and the design and cost notes. The headings match the sections that used to sit at the bottom of the README. `npm run evidence` re-checks every hash below on `qorechain-diana` (EVM chain ID `9800`) with no keys. Addresses: [README › Testnet addresses](../README.md#evidence-testnet-addresses); the main hashes with explorer links: [README › Proof table](../README.md#proof-table).

## Contents

1. [Full judging path](#full-judging-path)
2. [Where each attack or failure stops](#where-each-attack-or-failure-stops)
3. [Delivery receipt gate: what it proves and what it does not](#delivery-receipt-gate-what-it-proves-and-what-it-does-not)
4. [Evidence: testnet addresses](#evidence-testnet-addresses)
5. [Evidence: deploy, fund, and four scenes (20 November 2026)](#evidence-deploy-fund-and-four-scenes-20-november-2026)
6. [Evidence: practice escrow and Courier carry (21 November 2026)](#evidence-practice-escrow-and-courier-carry-21-november-2026)
7. [Evidence: delivery receipt gate (23 November 2026)](#evidence-delivery-receipt-gate-23-november-2026)
8. [Evidence: precompile spike results](#evidence-precompile-spike-results)
9. [Evidence: two-stage QCAI audit findings](#evidence-two-stage-qcai-audit-findings)
10. [Evidence: Foundry tests, fuzzing, and invariants](#evidence-foundry-tests-fuzzing-and-invariants)
11. [Evidence: design decisions and cost breakdown](#evidence-design-decisions-and-cost-breakdown)

---

## Full judging path

Everything below runs on QoreChain Diana (`qorechain-diana`, EVM chain ID `9800`) using test fUSD with no real value. If the live testnet RPC is unreachable, `/record` still replays all four recorded scenes and displays `"Could not reach the testnet"` rather than a false pass (see [Known limits](../README.md#known-limits)).

1. **Try to break it (no wallet, no setup).**
   Open [havenesc.vercel.app/attack](https://havenesc.vercel.app/attack) and click **Run all attacks**. Each group starts from a call the testnet really accepted (Escrow A's ML-DSA-87 release, Escrow D's receipt recording and its silent-panel timeout), replays it with `eth_call` against the chain state of the block just before it ran, and changes one thing per row: a flipped signature byte, a moved deadline, a forged `release(uint256,address)`, a replay, another sender, Carol's receipt, a ciphertext-only receipt, changed deliverable parts, an early timeout. A row counts only if the contract answers with the outcome it aims at; on 28 November 2026 all 13 rows did (3 controls accepted, 2 other-sender replays accepted, 8 refusals with the targeted error).

   *What it can't show:* it simulates calls, so the node's refusals before broadcast (no open EVM window, a classical window request) are shown by the recorded attempts on `/record`; it needs the testnet RPC to serve past blocks.
2. **Browser replay and live signature check (no wallet, no setup).**
   Open [havenesc.vercel.app/record](https://havenesc.vercel.app/record) and click **Verify all**. The page reads each recorded transaction from `https://evm-testnet.qore.host`, rebuilds the exact ML-DSA-87 message, fetches the signer's key from `pqcKeyStatus`, verifies the 4,627-byte signature in JavaScript via `@qorechain/pqc`, and matches `Released`/`Resolved` and fUSD `Transfer` logs against `client()` and `freelancer()`. It sends no transactions and holds no keys.

   *What it can't show:* the two classical-key attempts refused before broadcast have no transaction to read, `autoRelease` has no signature to check, and Scene 2's `cancel` reverts on its status check before any signature is read (see [Known limits](../README.md#known-limits)).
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
   `npm run evidence` reads `deployments/*.json` and re-checks every recorded hash on `qorechain-diana` via `@qorechain/mcp`. Current count: **134 passed, 0 failed** (re-run on 1 December 2026). It takes about 3–4 minutes: it reads every hash from the testnet one by one.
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

## Delivery receipt gate: what it proves and what it does not

The short version is in the [README](../README.md#delivery-receipt-gate-havenescrowv2).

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

## Evidence: testnet addresses

Network: `qorechain-diana` (EVM chain ID `9800`). Explorer: `https://explore.qore.network` (press **Testnet** once). Clickable links for the key addresses and transactions: [README › Proof table](../README.md#proof-table).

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

Same seven files, same order, same "Ethereum (EVM/Solidity)" setting ([`v2-stage-2-2026-11-28.pdf`](audit/v2-stage-2-2026-11-28.pdf)). The V2 source did not change between the two V2 stages (the 24 November commit added regression tests and docs only), so the rise from 35/100 to 78/100 is the auditor's own reading, not a fix. Unlike Stage 1, all six findings name functions that exist. Each was checked against the code; none needs a code change. The printed line numbers do not match the pasted file (`acknowledge` is at line 199, not 103), but the function names do.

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

Solidity `0.8.28`, optimizer 200 runs, `via_ir`: **111 Foundry tests total**, **0 failures** on 24 November 2026, again in CI run `46550521431` on 1 December 2026 (64 for `HavenEscrow`: the 61 recorded in `.gas-snapshot` plus 3 hostile-token tests; 47 for `HavenEscrowV2`). Forge 1.9 prints the invariants of each invariant suite as one suite entry, so its summary line reads `100 tests passed`; each invariant is still listed as `[PASS]` above it.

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
