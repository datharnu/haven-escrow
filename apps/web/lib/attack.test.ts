import { describe, expect, it } from "vitest";
import { decodeFunctionData, type Hex } from "viem";
import { BASES, ROWS, runRow, type Tx } from "./attack";
import { CallError, type Rpc } from "./verify";

// A recorded-shaped release call: release(0, deadline, 4,627-byte signature).
const SIG = `0x${"ab".repeat(4627)}` as Hex;
const release = BASES.find((b) => b.id === "release")!;

function fakeTx(input: Hex): Tx {
  return { from: "0x00000000000000000000000000000000000000a1", to: "0x00000000000000000000000000000000000000b2", input, block: 100n };
}

describe("attack bench rows", () => {
  it("has unique ids, a known base and an aim for every row", () => {
    expect(new Set(ROWS.map((r) => r.id)).size).toBe(ROWS.length);
    for (const row of ROWS) {
      expect(BASES.some((b) => b.id === row.base)).toBe(true);
      expect(row.expect.length).toBeGreaterThan(0);
    }
  });

  it("aims every refusal at an error the contract ABI declares", () => {
    for (const row of ROWS.filter((r) => !["accepted", "no such function"].includes(r.expect))) {
      const abi = BASES.find((b) => b.id === row.base)!.abi;
      expect(abi.some((x) => x.type === "error" && x.name === row.expect)).toBe(true);
    }
  });

  it("changes exactly one thing in the release call", async () => {
    const { encodeFunctionData } = await import("viem");
    const input = encodeFunctionData({ abi: release.abi, functionName: "release", args: [0n, 1795000000n, SIG] });
    const sent: { data: Hex; from: string; block: string }[] = [];
    const rpc: Rpc = async (_method, params) => {
      const [call, block] = params as [{ data: Hex; from: string }, string];
      sent.push({ data: call.data, from: call.from, block });
      throw new CallError("execution reverted", "0x37e8456b");
    };
    for (const id of ["release-sig", "release-deadline", "release-sender", "release-replay"]) {
      await runRow(rpc, ROWS.find((r) => r.id === id)!, fakeTx(input), release.abi);
    }
    const [sig, deadline, sender, replay] = sent;
    const a = decodeFunctionData({ abi: release.abi, data: sig.data }).args as readonly unknown[];
    expect(a[0]).toBe(0n);
    expect(a[1]).toBe(1795000000n);
    expect(a[2]).not.toBe(SIG);
    expect((a[2] as string).length).toBe(SIG.length);
    const d = decodeFunctionData({ abi: release.abi, data: deadline.data }).args as readonly unknown[];
    expect(d[1]).toBe(1795000001n);
    expect(d[2]).toBe(SIG);
    expect(sender.data).toBe(input);
    expect(sender.from).not.toBe(fakeTx(input).from);
    expect(sig.block).toBe("0x63"); // the block before the recorded one
    expect(replay.block).toBe("0x64"); // the recorded block itself
  });

  it("counts a row only when the answer matches its aim", async () => {
    const input = (await import("viem")).encodeFunctionData({ abi: release.abi, functionName: "release", args: [0n, 1n, SIG] });
    const reverts: Rpc = async () => {
      throw new CallError("execution reverted", "0x37e8456b"); // SignatureInvalid()
    };
    const accepts: Rpc = async () => "0x";
    const sigRow = ROWS.find((r) => r.id === "release-sig")!;
    const control = ROWS.find((r) => r.id === "release-control")!;
    expect((await runRow(reverts, sigRow, fakeTx(input), release.abi)).counts).toBe(true);
    expect((await runRow(accepts, sigRow, fakeTx(input), release.abi)).counts).toBe(false);
    expect((await runRow(accepts, control, fakeTx(input), release.abi)).counts).toBe(true);
    expect((await runRow(reverts, control, fakeTx(input), release.abi)).counts).toBe(false);
  });
});
