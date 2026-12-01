# Haven Escrow: project page (build.qorechain.io)

Form-ready text for the project page, in the order of the form. Every address, hash and count below is copied from `README.md`, `docs/kits.md`, `docs/AUDIT.md` and `deployments/*.json` (checked 1 December 2026); `npm run evidence` re-checks them on `qorechain-diana`. Track: **Post-Quantum dApp**.

## 1. Project name and tagline

**Project name:** Haven Escrow

**Tagline:** Pay a freelancer in milestones without a stolen key being able to redirect the money.

## 2. Description

Freelancers in Nigeria and across Africa paid by clients abroad usually wait on someone else: a platform that can hold or freeze a payout, a card payment the client can charge back after delivery, a transfer that takes days. Haven Escrow holds each milestone in a QoreChain contract with no owner, admin or upgrade key. Funds can only reach the client or freelancer fixed at creation; no function takes a recipient. Delivery, release, dispute and cancel each need a fresh ML-DSA-87 signature checked on chain, so a stolen classical key moves nothing: on testnet, five attempts moved 0 fUSD. Disputes settle by a 2-of-3 arbiter quorum. In V2, the client's own ML-DSA-87 delivery receipt, stored by Courier, makes a silent panel pay the freelancer in full. The deliverable is sealed with ML-KEM-1024. Try it with no wallet: https://havenesc.vercel.app/record, click **Verify all**, or create and attack a live escrow at https://havenesc.vercel.app/practice.

## 3. How it's made

**Contracts.** `EscrowFactory` creates `HavenEscrow` (up to 8 milestones, five registered parties); `EscrowFactoryV2` creates `HavenEscrowV2`, which adds `acknowledge`: it records the client's receipt from Courier's `DeliveryReceipts` when it matches the milestone commitment, and `resolveTimeout` then pays `receivedSplitBps`. `msg.sender` carries no authority; any relayer can submit a signed call.

**Post-quantum.** The constructor checks `pqcKeyStatus` (`0x…0a02`) for all five parties; every signed action calls `pqcVerify` (`0x…0a01`) over chain, escrow, signer, action, nonce, deadline and arguments, through `PqAuth`/`PqQuorum` from haven-pq-kit. The file key is sealed with QoreSeal to the client's registered ML-KEM-1024 key and Shamir-split 2-of-3 across the arbiters; only a hash is on chain.

**QoreChain pieces.** Every action in a scoped EVM window opened by a hybrid ML-DSA-87 transaction (a classical open was refused, `code 20`); keys registered with proof of possession; fUSD via `MsgConvertCoin`; MCP in `npm run evidence`; QoreScan in `npm run cbom:check`; QoreX and wallet adapter on `/practice`.

**Testing.** 111 Foundry tests (fuzz, invariants, hostile-token; `forge test` prints 100), 23 TypeScript, 46 web; `npm run evidence` 134 passed, 0 failed (re-run 1 December 2026).

**QCAI.** `HavenEscrow` Stage 1 and 2 plus `HavenEscrowV2` Stage 1, all 35/100 with findings citing functions not in the code. `HavenEscrowV2` Stage 2 (28 November 2026), on the same unchanged source, scored 78/100: its 6 findings name real functions, and each is answered in the code with no change needed. Audit: `docs/audit/` (PDFs), mapped in `docs/AUDIT.md`.

**Limits.** Two colluding arbiters can choose any split and open the file; testnet only, no external audit.

README: "Check it in 2 minutes", "Where the PQC checks are (for jurors)", "Credits"; full evidence in `docs/EVIDENCE.md`.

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

Same rows as the README [Proof table](https://github.com/datharnu/haven-escrow#proof-table), plus four more.

**How to open these.** The explorer starts on mainnet: if a link says "Transaction not found", press **Testnet** once in its header (it reloads the same page and remembers the choice). Each **JSON** link reads the same record straight from the Diana REST API and needs no switch. EVM (`0x…`) transactions travel inside a Cosmos transaction and the explorer indexes only that carrier, so their **explorer** link opens the carrier (a different hash, holding one `MsgEthereumTx`), while the **JSON** link finds it by the `0x` hash. A refused (reverted) EVM call still shows "success" on the explorer because its fee was paid: the refusal is `"ethereumTxFailed": "execution reverted"` in the JSON, and receipt status `0x0` in `npm run evidence` and on https://havenesc.vercel.app/record (**Verify all**).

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
| **Success.** `autoRelease` after the 120-second review paid 1.000000 fUSD with no new signature (Escrow B) | `0xf542a066e48d104fabcde058661775ccb3d3c9c6b538d7b52d97f1bb991cd558` | [explorer](https://explore.qore.network/tx/1165C8D700CFC8E588A6C4E8BA2026DA7FAA34CCC8E60043BEE2D017BAB1BF20) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270xf542a066e48d104fabcde058661775ccb3d3c9c6b538d7b52d97f1bb991cd558%27) |
| **Success.** Silent arbiters: `resolveTimeout` applied the 5000 bps default split (Escrow C) | `0xfab97156407bc608077a8c2187f5159a094084e105834b91bdb9188ec34c78e6` | [explorer](https://explore.qore.network/tx/BAF9754199DBB0F0FAC7575EF54436DC4E55B5B38B318E725E6AEAE71B79E5E6) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270xfab97156407bc608077a8c2187f5159a094084e105834b91bdb9188ec34c78e6%27) |
| **Refused.** Scene 6: `acknowledge` with Carol's own receipt reverted `NoReceipt` (Escrow D) | `0x455743ae0c08b4adb932fb80c6013d057fe1d9e32726e30419ea1ff9b5ae6e89` | [explorer](https://explore.qore.network/tx/12CDB3A053C1ECD61C39F3E13DEA80718739DCB1939EC99B1A25A9E4F9B6EEAD) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270x455743ae0c08b4adb932fb80c6013d057fe1d9e32726e30419ea1ff9b5ae6e89%27) |
| **Success.** Scene 6: `acknowledge` recorded the client's own receipt after the client disputed | `0xd797ce77247c9236583cdee24fc09402cb609118dd6c51a9b7395d10c0d1ffce` | [explorer](https://explore.qore.network/tx/0CCC199ABD9D8F914FDF7E347E44D8F23D33DC7CAE4E27C8A68062CA5FD6A275) · [JSON](https://api-testnet.qore.host/cosmos/tx/v1beta1/txs?query=ethereum_tx.ethereumTxHash%3D%270xd797ce77247c9236583cdee24fc09402cb609118dd6c51a9b7395d10c0d1ffce%27) |

The other two classical-key attempts were refused before broadcast and have no hash. Check everything with no wallet: https://havenesc.vercel.app/record (**Verify all**), https://havenesc.vercel.app/attack, or `npm run evidence`.

## 7. Links

- Repository (Apache-2.0): https://github.com/datharnu/haven-escrow
- Live demo: https://havenesc.vercel.app (rule and refusals) · https://havenesc.vercel.app/attack (try to break it) · https://havenesc.vercel.app/record (replay + Verify all, no wallet) · https://havenesc.vercel.app/practice (create and attack a live 0.1 fUSD escrow)
- Video (2:37): https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view
- Audit: `docs/audit/` (QCAI PDFs) and https://github.com/datharnu/haven-escrow/blob/master/docs/AUDIT.md
- For judges:
  - Check it in 2 minutes: https://github.com/datharnu/haven-escrow#check-it-in-2-minutes
  - Where the PQC checks are: https://github.com/datharnu/haven-escrow#where-the-pqc-checks-are-for-jurors
  - Judging rubric: https://github.com/datharnu/haven-escrow#judging-rubric-official-weights
  - Delivery receipt gate (V2): https://github.com/datharnu/haven-escrow#delivery-receipt-gate-havenescrowv2
  - Credits: https://github.com/datharnu/haven-escrow#credits
  - Testnet addresses: https://github.com/datharnu/haven-escrow#evidence-testnet-addresses
  - Full evidence (every hash, QCAI tables, tests): https://github.com/datharnu/haven-escrow/blob/master/docs/EVIDENCE.md

## 8. Discord summary

> **Haven Escrow** (Post-Quantum dApp): milestone escrow for freelancers in Nigeria and across Africa paid by clients abroad. A stolen key cannot redirect the money.
> No owner, no admin, no recipient argument: funds reach only the client or freelancer fixed at creation. Every deliver/release/dispute/cancel needs a fresh ML-DSA-87 signature (`pqcVerify`); disputes go to a 2-of-3 arbiter quorum. On Diana, the client's own classical key tried five ways and moved 0 fUSD.
> New in V2 (Escrow D, Scene 6): the client's own ML-DSA-87 Courier delivery receipt decided a silent-panel dispute. The freelancer got 100%, and receipts from another key or over another hash were refused.
> Try it, no wallet: https://havenesc.vercel.app/record (Verify all) · https://havenesc.vercel.app/practice
> `npm run evidence` 134/134 · 111 Foundry tests incl. hostile-token · QCAI V1 both stages + V2 both stages (35/100, then 78/100 on the same source) mapped in `docs/AUDIT.md`
> Repo: https://github.com/datharnu/haven-escrow · Video: https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view
