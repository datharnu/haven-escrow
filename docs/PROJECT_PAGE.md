# Haven Escrow: project page (build.qorechain.io)

Form-ready text for the project page, in the order of the form. Every address, hash and count below is copied from `README.md`, `docs/kits.md`, `docs/AUDIT.md` and `deployments/*.json` (checked 24 November 2026); `npm run evidence` re-checks them on `qorechain-diana`. Track: **Post-Quantum dApp**.

## 1. Project name and tagline

**Project name:** Haven Escrow

**Tagline:** Pay a freelancer in milestones without a stolen key being able to redirect the money.

## 2. Description

Freelancers in Nigeria and across Africa paid by clients abroad usually wait on someone else: a platform that can hold or freeze a payout, a card payment the client can charge back after delivery, a transfer that takes days. Haven Escrow holds each milestone in a QoreChain contract with no owner, admin or upgrade key. Funds can only reach the client or freelancer fixed at creation; no function takes a recipient. Delivery, release, dispute and cancel each need a fresh ML-DSA-87 signature checked on chain, so a stolen classical key moves nothing: on testnet, five attempts moved 0 fUSD. Disputes settle by a 2-of-3 arbiter quorum. In V2, the client's own ML-DSA-87 delivery receipt, stored by Courier, makes a silent panel pay the freelancer in full. The deliverable is sealed with ML-KEM-1024. Try it with no wallet: https://havenesc.vercel.app/record, click **Verify all**, or create and attack a live escrow at https://havenesc.vercel.app/practice.

## 3. How it's made

**Contracts.** `EscrowFactory` creates `HavenEscrow` (up to 8 milestones, five registered parties); `EscrowFactoryV2` creates `HavenEscrowV2`, which adds `acknowledge`: it records the client's receipt from Courier's `DeliveryReceipts` when it matches the milestone commitment, and `resolveTimeout` then pays `receivedSplitBps`. `msg.sender` carries no authority; any relayer can submit a signed call.

**Post-quantum.** The constructor checks `pqcKeyStatus` (`0x…0a02`) for all five parties; every signed action calls `pqcVerify` (`0x…0a01`) over chain, escrow, signer, action, nonce, deadline and arguments, through `PqAuth`/`PqQuorum` from haven-pq-kit. The file key is sealed with QoreSeal to the client's registered ML-KEM-1024 key and Shamir-split 2-of-3 across the arbiters; only a hash is on chain.

**QoreChain pieces.** Every action in a scoped EVM window opened by a hybrid ML-DSA-87 transaction (a classical open was refused, `code 20`); keys registered with proof of possession; fUSD via `MsgConvertCoin`; MCP in `npm run evidence`; QoreScan in `npm run cbom:check`; QoreX and wallet adapter on `/practice`.

**Testing.** 111 Foundry tests (fuzz, invariants, hostile-token), 23 TypeScript, 42 web; `npm run evidence` 134 passed, 0 failed.

**QCAI.** `HavenEscrow` Stage 1 and 2 plus `HavenEscrowV2` Stage 1, all 35/100 with findings citing functions not in the code. `HavenEscrowV2` Stage 2 (28 November 2026), on the same unchanged source, scored 78/100: its 6 findings name real functions, and each is answered in the code with no change needed. Audit: `docs/audit/` (PDFs), mapped in `docs/AUDIT.md`.

**Limits.** Two colluding arbiters can choose any split and open the file; testnet only, no external audit.

README: "Judge it in 5 minutes", "Where the PQC checks are (for jurors)", "Credits".

## 4. Kits & SDKs to tick

Ticked (each is in a dependency file and imported):

- ✅ **QoreChain SDK**: `@qorechain/sdk` 0.14.0 in `scripts/lib/chain.ts`, `src/ts/receipt-gate.ts`, `apps/web/lib/practice-chain.ts`; `@qorechain/evm` 0.14.0 (`evmWindowCost`) in `apps/web/lib/practice-chain.ts`, `scripts/spike.ts`.
- ✅ **qorechain-pqc**: `@qorechain/pqc` 0.2.3; `mldsa87.verify` in the browser, `apps/web/lib/verify.ts` (powers `/record`).
- ✅ **QoreSeal**: `@qorechain/qoreseal` 0.1.0; `seal`/`open` in `src/ts/deliverable.ts`, `apps/web/lib/practice-seal.ts`.
- ✅ **MCP + qore CLI**: `@qorechain/mcp` 0.1.1; `scripts/evidence.ts` (134 checks). MCP only; the qore CLI is not used.
- ✅ **QoreScan**: `@qorechain/qorescan` 0.1.0 (dev); `scripts/cbom.ts`, CI `npm run cbom:check`.
- ✅ **QoreX integrations**: `@qorechain/qorex-types` 0.1.0; `qorexSignAndBroadcast` in `apps/web/lib/practice-wallet.ts` (funds `/practice` from QoreX).
- ✅ **Wallet adapter**: `@qorechain/wallet-adapter` 0.6.0; `addQoreEvmToWallet` in `apps/web/lib/practice-wallet.ts` (`/practice` only).
- ✅ **QoreSign** (weak): `@qorechain/qoresign` 0.1.0; used only by the copied Courier receipt code `apps/web/vendor/courier/receipt.ts` in the Courier-carry flow. Keep, do not emphasise.

Unticked:

- ❌ **create-qorechain-dapp**: not used (`docs/kits.md`; never auto-verifies).
- ❌ **Asset Kit**, **RDK**, **Chain bridge**, **Custody kit**, **Handles**, **PQ light client**: not referenced.

## 5. Network features to tick

| Feature | Tick | How it verifies | Evidence |
| --- | --- | --- | --- |
| EVM window (incl. scoped) | ✅ | Auto | Scoped windows (`[factory]`, `[A, B]`, `[factoryV2]`); fund window `41C8F14C…E3F2` (`deployments/fund-client.json`); create-inside-scoped-window spike `0xa0021315…c2e0` (`deployments/spikes.json`) |
| Hybrid ML-DSA-87 transactions | ✅ | Auto | Window opens; classical-only open refused `code 20` (Scene 2, `deployments/scene-2-rehearse.json`) |
| PQC key registration with proof of possession | ✅ | Auto | Five parties, e.g. client `ED25E911…FEFB` (`deployments/accounts.json`); the constructor refuses a party without it |
| QoreSeal and the encryption key registry | ✅ | Auto | Deliverable sealed to registry ML-KEM-1024 keys (`src/ts/deliverable.ts`, `readVerifiedKemKey`); client KEM publication `EB78BC7A…669D` (`deployments/accounts.json`) |
| Test tokens fUSD/fETH/fBTC | ✅ | Auto (fUSD) | Client `MsgConvertCoin` `9270876C…FBFF` (`deployments/fund-client.json`); release `0x2ef9eac1…898a` (`deployments/scene-1.json`) |
| MCP server or qore CLI | ✅ | Auto | `scripts/evidence.ts` re-checks 134 items via `@qorechain/mcp` |
| QoreScan | ✅ | Auto | `scripts/cbom.ts`, CI `npm run cbom:check` |
| Solidity PQC key status | ✅ | Declared, **checked by hand** | `src/HavenEscrow.sol:136-138`, `src/HavenEscrowV2.sol:157-159` → `PqAuth.init`/`PqQuorum.init` → `0x…0a02` for all five parties |
| Solidity PQC signature check | ✅ | Declared, **checked by hand** | `src/HavenEscrow.sol:163,174,207,223,241-242` → `PqAuth.authorize`/`PqQuorum.authorizeQuorum` → `0x…0a01`; replay reverted `0xd5634f54…30ac` (`deployments/spikes.json`) |
| AMM pools | ❌ | — | Not used: `scripts/fund-client.ts` only quotes pool 2 and refuses to swap |
| Smart accounts and spending rules | ❌ | — | No smart-account code |
| Cross-VM, Approved Native contracts, Sign In With QoreChain | ❌ | — | Not used |

**Shared deployer caveat.** `spike` (`qor143f0…u9fl`) deploys and relays for all four Haven entries, so **AMM pools** and **Smart accounts and spending rules** may show Verified from Courier's and Steward's transactions. Leave them unticked/declared-off. Suggested line for the page: "Some badges show Verified because our shared deployer `spike` also serves our other Haven entries. Haven Escrow does not use AMM pools or smart accounts."

## 6. Addresses to list on the page

Network `qorechain-diana`, EVM chain ID 9800.

| Role | qor1 | 0x |
| --- | --- | --- |
| Client | `qor1hygl6sluskpxj373uyggfev5lzuage4l69zv9q` | `0xB911fD43FC85826947d1E11084e594f8b9D466bf` |
| Freelancer | `qor1f5x5jggqyg8e05rlaf5xztlwwrlsxamy9j2pxw` | `0x4D0D492100220F97d07fEa68612fee70ff037764` |
| Arbiter 1 | `qor12kfhuvhykw7k9fyukaexldjw07d2m9zuu9un4v` | `0x55937e32E4B3Bd62a49CB7726fB64E7f9AAd945C` |
| Arbiter 2 | `qor1qranaxl35r95mue9qyqqffvhytcvdgjg5agc9e` | `0x00fb3E9Bf1A0cb4DF325010004a59722f0c6a248` |
| Arbiter 3 | `qor1lq0x9xwwcnsv79hat5q56ycg8hhvvyr9ymya83` | `0xf81E6299CeC4E0Cf16Fd5D014D13083DeEc61065` |
| Spike (deployer & relayer, not a party) | `qor143f0ghn8slqguwez73087dvq8lqnuuukqdu9fl` | `0xaC52f45E6787c08E3B22f45e7f35803Fc13e7396` |
| `EscrowFactory` | — | `0xf30bfc219987E60e849D5cF9e7351b7380eEc09B` |
| Escrow A (two milestones, 1-day review) | — | `0xE22ff1Cd5d4B9a496C68FeD4946f2cE1dd8954Bd` |
| Escrow B (120-second review) | — | `0xffd1a9375Ab108Ebe0E439574b5e1D7aA050121A` |
| Escrow C (60-second arbiter timeout) | — | `0xB4410fcC2348212e22c10c1ed302f17225F6F49b` |
| Practice Escrow | — | `0xb0d8Da3B7979120E6877016810D39a792a3Bdf90` |
| Courier-Carry Escrow | — | `0x14312980702C0e2c9b85f3478ba9396e59054706` |
| `EscrowFactoryV2` | — | `0x9b6b91f20C6Fbb198d2c84000a7d5854c1F72856` |
| Escrow D (`HavenEscrowV2`, 180-second arbiter timeout) | — | `0x5f355a9fefc20D13FA99588a70Aa0de635C669da` |
| `DeliveryReceipts` (Courier's, read by V2) | — | `0x06b52afc4a151b0efa260e2adcdf2d477632cb56` |
| fUSD (ERC-20, 6 decimals) | — | `0x97143B771D34ddb9130b807b135Ae675A5a963CA` |
| PQC precompiles | — | `pqcVerify` `0x0000000000000000000000000000000000000a01`, `pqcKeyStatus` `0x0000000000000000000000000000000000000a02` |

### Key transactions

| What happened | Transaction |
| --- | --- |
| Client's ML-DSA-87 release paid 1.000000 fUSD to the named freelancer (Escrow A) | `0x2ef9eac1ad5f785e5ac8f984445b8a19977a01e6482ee1032d176cd4bbf1898a` |
| Client's classical key sent a junk signature inside an open window: `SignatureInvalid`, 0 fUSD moved | `0x23d8d74315ded0ce5aa1cd19c820ffecfaa164bf1bd3ca32f08b2be81699fd9b` |
| Two of three arbiters signed a 70/30 split | `0xd1fd4cac9a1565ee665df65d9d5f239e98ec72ec8fc9d25df7ce8099f079a448` |
| `autoRelease` after the 120-second review, no new signature (Escrow B) | `0xf542a066e48d104fabcde058661775ccb3d3c9c6b538d7b52d97f1bb991cd558` |
| Silent arbiters: `resolveTimeout` applied the 5000 bps default split (Escrow C) | `0xfab97156407bc608077a8c2187f5159a094084e105834b91bdb9188ec34c78e6` |
| Scene 6: receipt naming the client but signed by Courier's Carol, refused `SignatureInvalid` | `0xf5339018b71e1fb29d60d660fc47dea32eed5d90d81dd570031055342cb97962` |
| Scene 6: `acknowledge` with Carol's own receipt, refused `NoReceipt` (Escrow D) | `0x455743ae0c08b4adb932fb80c6013d057fe1d9e32726e30419ea1ff9b5ae6e89` |
| Scene 6: `acknowledge` recorded the client's own receipt after the client disputed | `0xd797ce77247c9236583cdee24fc09402cb609118dd6c51a9b7395d10c0d1ffce` |
| Scene 6: silent panel, `resolveTimeout` paid the freelancer 100,000 fUSD base units, client 0 | `0xd9c87de7ebc5c70a6b9d298b0f4b889d63f4b292182fc001963803fec5074d93` |

Explorer: https://explore.qore.network. If a hash does not render, paste it into the explorer search, or open `/record` and click **Verify all**.

## 7. Links

- Repository (Apache-2.0): https://github.com/datharnu/haven-escrow
- Live demo: https://havenesc.vercel.app (rule and refusals) · https://havenesc.vercel.app/record (replay + Verify all, no wallet) · https://havenesc.vercel.app/practice (create and attack a live 0.1 fUSD escrow)
- Video (2:12): https://drive.google.com/file/d/1wSIiXRKBrQQs0Vj_FWQM7kPbS_t-Pifx/view
- Audit: `docs/audit/` (QCAI PDFs) and https://github.com/datharnu/haven-escrow/blob/master/docs/AUDIT.md
- For judges:
  - Judge it in 5 minutes: https://github.com/datharnu/haven-escrow#judge-it-in-5-minutes
  - Where the PQC checks are: https://github.com/datharnu/haven-escrow#where-the-pqc-checks-are-for-jurors
  - Judging rubric: https://github.com/datharnu/haven-escrow#judging-rubric-official-weights
  - Delivery receipt gate (V2): https://github.com/datharnu/haven-escrow#delivery-receipt-gate-havenescrowv2
  - Credits: https://github.com/datharnu/haven-escrow#credits
  - Testnet addresses: https://github.com/datharnu/haven-escrow#evidence-testnet-addresses

## 8. Discord summary

> **Haven Escrow** (Post-Quantum dApp): milestone escrow for freelancers in Nigeria and across Africa paid by clients abroad. A stolen key cannot redirect the money.
> No owner, no admin, no recipient argument: funds reach only the client or freelancer fixed at creation. Every deliver/release/dispute/cancel needs a fresh ML-DSA-87 signature (`pqcVerify`); disputes go to a 2-of-3 arbiter quorum. On Diana, the client's own classical key tried five ways and moved 0 fUSD.
> New in V2 (Escrow D, Scene 6): the client's own ML-DSA-87 Courier delivery receipt decided a silent-panel dispute. The freelancer got 100%, and receipts from another key or over another hash were refused.
> Try it, no wallet: https://havenesc.vercel.app/record (Verify all) · https://havenesc.vercel.app/practice
> `npm run evidence` 134/134 · 111 Foundry tests incl. hostile-token · QCAI V1 both stages + V2 both stages (35/100, then 78/100 on the same source) mapped in `docs/AUDIT.md`
> Repo: https://github.com/datharnu/haven-escrow · Video: https://drive.google.com/file/d/1wSIiXRKBrQQs0Vj_FWQM7kPbS_t-Pifx/view
