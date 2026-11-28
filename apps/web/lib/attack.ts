import {
  decodeErrorResult,
  decodeFunctionData,
  encodeFunctionData,
  toFunctionSelector,
  type Abi,
  type Address,
  type Hex,
} from "viem";
import v1Json from "./abi/haven-escrow.json";
import v2Json from "./abi/haven-escrow-v2.json";
import { CallError, type Rpc } from "./verify";

/**
 * The attack bench. Every row starts from a call the chain really accepted, replays it with
 * `eth_call` against the chain state of the block just before it ran, and changes one thing.
 * A row counts only if the contract answers with the outcome the row aims at. Nothing is sent.
 */

const abiOf = (json: unknown): Abi => ((json as { abi?: Abi }).abi ?? (json as Abi));
const V1 = abiOf(v1Json);
const V2 = abiOf(v2Json);

export type Base = {
  id: string;
  title: string;
  escrow: string; // label, e.g. "Escrow A"
  tx: Hex; // the recorded accepted transaction
  abi: Abi;
};

export const BASES: Base[] = [
  {
    id: "release",
    title: "The client's ML-DSA-87 release of milestone 0",
    escrow: "Escrow A (HavenEscrow)",
    tx: "0x2ef9eac1ad5f785e5ac8f984445b8a19977a01e6482ee1032d176cd4bbf1898a",
    abi: V1,
  },
  {
    id: "acknowledge",
    title: "Recording the client's delivery receipt",
    escrow: "Escrow D (HavenEscrowV2)",
    tx: "0xd797ce77247c9236583cdee24fc09402cb609118dd6c51a9b7395d10c0d1ffce",
    abi: V2,
  },
  {
    id: "timeout",
    title: "The silent-panel timeout that paid the freelancer in full",
    escrow: "Escrow D (HavenEscrowV2)",
    tx: "0xd9c87de7ebc5c70a6b9d298b0f4b889d63f4b292182fc001963803fec5074d93",
    abi: V2,
  },
];

const OTHER_SENDER: Address = "0x000000000000000000000000000000000000dEaD";

export type Tx = { from: Address; to: Address; input: Hex; block: bigint };

/** What one row changes. `block` is relative to the recorded block unless `atBlock` is set. */
export type Change = {
  data?: (input: Hex, abi: Abi) => Hex;
  from?: Address;
  blockOffset?: bigint; // default -1: the state just before the recorded call ran
  atBlock?: bigint;
};

export type Row = {
  id: string;
  base: string;
  change: string; // what the row changes, in plain words
  expect: string; // "accepted" or an error name
  why: string;
  edit: Change;
};

function flipSignatureByte(input: Hex, abi: Abi): Hex {
  const { functionName, args } = decodeFunctionData({ abi, data: input });
  const list = [...(args as readonly unknown[])];
  const sig = list[list.length - 1] as Hex;
  const at = 2 + 2 * 1000; // a byte inside the 4,627-byte signature
  const flipped = (sig.slice(0, at) + (sig[at] === "0" ? "1" : "0") + sig.slice(at + 1)) as Hex;
  list[list.length - 1] = flipped;
  return encodeFunctionData({ abi, functionName, args: list });
}

function setArg(index: number, value: (old: unknown) => unknown) {
  return (input: Hex, abi: Abi): Hex => {
    const { functionName, args } = decodeFunctionData({ abi, data: input });
    const list = [...(args as readonly unknown[])];
    list[index] = value(list[index]);
    return encodeFunctionData({ abi, functionName, args: list });
  };
}

function flipPartByte(input: Hex, abi: Abi): Hex {
  return setArg(3, (parts) => {
    const p = [...(parts as Hex[])];
    p[0] = (p[0].slice(0, -1) + (p[0].endsWith("0") ? "1" : "0")) as Hex;
    return p;
  })(input, abi);
}

/** A function the escrow does not have: release(uint256,address), which would name a recipient. */
function forgedRecipient(input: Hex, abi: Abi): Hex {
  const { args } = decodeFunctionData({ abi, data: input });
  const m = (args as readonly unknown[])[0] as bigint;
  const selector = toFunctionSelector("release(uint256,address)");
  return (selector + m.toString(16).padStart(64, "0") + OTHER_SENDER.slice(2).toLowerCase().padStart(64, "0")) as Hex;
}

export const ROWS: Row[] = [
  { id: "release-control", base: "release", change: "Nothing: the recorded call, replayed as it was", expect: "accepted",
    why: "The control. If this failed, every refusal below would prove nothing.", edit: {} },
  { id: "release-sender", base: "release", change: "Sent from a different address", expect: "accepted",
    why: "msg.sender carries no authority. A relayer or a stolen classical key can submit the signed call, and release still pays only the freelancer fixed at creation.", edit: { from: OTHER_SENDER } },
  { id: "release-sig", base: "release", change: "One byte of the 4,627-byte ML-DSA-87 signature flipped", expect: "SignatureInvalid",
    why: "pqcVerify checks the signature on chain.", edit: { data: flipSignatureByte } },
  { id: "release-deadline", base: "release", change: "Deadline moved by one second", expect: "SignatureInvalid",
    why: "The deadline is part of the signed message.", edit: { data: setArg(1, (d) => (d as bigint) + 1n) } },
  { id: "release-recipient", base: "release", change: "Called as release(uint256,address), naming a recipient", expect: "no such function",
    why: "No function on the escrow accepts a recipient address.", edit: { data: forgedRecipient } },
  { id: "release-replay", base: "release", change: "The same call replayed after it ran", expect: "WrongStatus",
    why: "The milestone is already Released, so the status check refuses it before the signature is read.", edit: { blockOffset: 0n } },
  { id: "ack-control", base: "acknowledge", change: "Nothing: the recorded call, replayed as it was", expect: "accepted",
    why: "The control.", edit: {} },
  { id: "ack-sender", base: "acknowledge", change: "Sent from a different address", expect: "accepted",
    why: "Anyone may record the client's receipt; the sender chooses nothing.", edit: { from: OTHER_SENDER } },
  { id: "ack-carol", base: "acknowledge", change: "Points at Carol's own receipt for the same file (counter 2)", expect: "NoReceipt",
    why: "Only a receipt signed by the client's registered key counts.", edit: { data: setArg(2, () => 2n) } },
  { id: "ack-ciphertext", base: "acknowledge", change: "Points at the client's receipt over the ciphertext only (counter 1)", expect: "NoReceipt",
    why: "A receipt that does not cover the commitment (and the file key envelope) does not count.", edit: { data: setArg(2, () => 1n) } },
  { id: "ack-parts", base: "acknowledge", change: "One byte of the deliverable parts changed", expect: "CommitmentMismatch",
    why: "The parts must hash to the commitment stored for this escrow and milestone.", edit: { data: flipPartByte } },
  { id: "timeout-control", base: "timeout", change: "Nothing: the recorded call, replayed as it was", expect: "accepted",
    why: "The control: with the client's receipt on record, the silent panel pays the freelancer 100%.", edit: {} },
  { id: "timeout-early", base: "timeout", change: "Called right after the dispute, before the 180-second timeout", expect: "TooEarly",
    why: "The arbiter timeout agreed at creation has not passed.", edit: { atBlock: 10614531n } },
];

export type Outcome = { kind: "accepted" } | { kind: "reverted"; error: string; selector?: Hex };

export type RowResult = {
  row: Row;
  block: bigint;
  outcome: Outcome;
  counts: boolean; // the contract answered with the outcome the row aims at
};

export async function readTx(rpc: Rpc, hash: Hex): Promise<Tx> {
  const t = (await rpc("eth_getTransactionByHash", [hash])) as { from: Address; to: Address; input: Hex; blockNumber: Hex } | null;
  if (!t) throw new Error(`The testnet does not know ${hash}.`);
  return { from: t.from, to: t.to, input: t.input, block: BigInt(t.blockNumber) };
}

function nameRevert(data: Hex | undefined, abi: Abi): Outcome {
  if (!data || data === "0x") return { kind: "reverted", error: "no such function" };
  try {
    const { errorName } = decodeErrorResult({ abi, data });
    return { kind: "reverted", error: errorName, selector: data.slice(0, 10) as Hex };
  } catch {
    return { kind: "reverted", error: `unknown error ${data.slice(0, 10)}`, selector: data.slice(0, 10) as Hex };
  }
}

export async function runRow(rpc: Rpc, row: Row, tx: Tx, abi: Abi): Promise<RowResult> {
  const block = row.edit.atBlock ?? tx.block + (row.edit.blockOffset ?? -1n);
  const data = row.edit.data ? row.edit.data(tx.input, abi) : tx.input;
  const from = row.edit.from ?? tx.from;
  let outcome: Outcome;
  try {
    await rpc("eth_call", [{ from, to: tx.to, data, gas: "0x2dc6c0" }, `0x${block.toString(16)}`]);
    outcome = { kind: "accepted" };
  } catch (error) {
    if (!(error instanceof CallError)) throw error;
    outcome = nameRevert(error.data, abi);
  }
  const got = outcome.kind === "accepted" ? "accepted" : outcome.error;
  return { row, block, outcome, counts: got === row.expect };
}

export async function runAll(rpc: Rpc, onResult?: (r: RowResult) => void): Promise<RowResult[]> {
  const txs = new Map<string, Tx>();
  const out: RowResult[] = [];
  for (const row of ROWS) {
    const base = BASES.find((b) => b.id === row.base)!;
    if (!txs.has(base.id)) txs.set(base.id, await readTx(rpc, base.tx));
    const r = await runRow(rpc, row, txs.get(base.id)!, base.abi);
    out.push(r);
    onResult?.(r);
  }
  return out;
}
