# Shot list

The film is recorded: [demo video (2:37)](https://drive.google.com/file/d/1dryp0btJCzUQ4NyZBWE5fi0Qazn40GY8/view), a motion-graphics explainer built from the recorded evidence plus an unedited recording of the live `/record` page (30 November 2026 cut). What follows is the original shot list (planned at 2 minutes 55 seconds, written before filming) to film from https://havenesc.vercel.app; the final cut differs.

Say the words as written. Do not add a wallet, a new transaction, or a third name.

Every shot is on the site. No third name is on `/` and `/record`. The sealed file is on `/record` for scenes 1 and 3. Try to steal the pay is on `/practice` and needs a funded practice deal in that browser. The steal recorded on 21 November 2026 is in `deployments/practice.json`.

"Courier delivers, Escrow pays" ran on 21 November 2026. Shorten shot 2 from 35 seconds to 20 seconds and add the spare shot. The film stays under 3 minutes.

| Time | Shot | Where | Say this |
| --- | --- | --- | --- |
| 0:00–0:15 | The one rule | `/` | "Funds leave only for the two names on the line. A release needs a fresh ML-DSA-87 signature, or a timeout those two people already accepted." |
| 0:15–0:50 | The four scenes | `/record` | Open each scene and read its title only. "A normal release. The classical key. Two arbiters. The review runs out. All four already happened on 20 November 2026. Opening one does not send a transaction." |
| 0:50–1:15 | The check | `/record`, scene "Two arbiters", step "Two arbiters, 7000 bps" | Start after Verify all has finished. "The page read the testnet. Both signatures verify. 700000 went to the freelancer and 300000 went back to the client. No other address was paid." |
| 1:15–1:35 | No third name | `/` and `/record` | "Every function that can move funds is on this list. The only addresses are the two names from creation, and the three arbiters on the factory call. No later call takes a payee." |
| 1:35–1:55 | The sealed file | `/record`, scenes 1 and 3 | "The chain stored a commitment, not the file. This page recomputes that commitment. It cannot open the file, and neither can anyone holding one share." |
| 1:55–2:25 | Try to steal the pay | `/practice`, a funded practice deal. Never Escrow A or B | "This is a new escrow, with tiny amounts. The page holds only the classical key. A classical window is refused before broadcast. A bad signature is SignatureInvalid, and the fUSD stays in the escrow. A replayed signature was refused in scene two of the record. There is no field for a third name." |
| 2:25–2:40 | The audit | `docs/AUDIT.md` in the repository | "Both reports score 35 out of 100. They name withdraw and setFee. Those functions are not in the source. The contract was not changed to chase the score." |
| 2:40–2:55 | The repository | The GitHub README | "The hashes are in the repository. npm run evidence re-checks them with no key. The film is this page. The rule is the first line." |

Spare. Replace 15 seconds of shot 2:

| Time | Shot | Where | Say this |
| --- | --- | --- | --- |
| 0:35–0:50 | Courier delivers, Escrow pays | `/practice`, section "Courier delivers, Escrow pays" | "Courier carried the file, and the client signed its receipt. The freelancer delivered that same ciphertext, and the client paid the stored freelancer. HavenEscrow does not read Courier. The page checks the link." |
