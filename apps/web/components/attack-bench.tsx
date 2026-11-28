"use client";

import { useState } from "react";
import { BASES, ROWS, runAll, type RowResult } from "@/lib/attack";
import { browserRpc } from "@/lib/rpc";
import { NETWORK, NetworkError } from "@/lib/verify";

function short(value: string) {
  return `${value.slice(0, 10)}…${value.slice(-6)}`;
}

/** The attack bench: replays recorded accepted calls with one change each, by eth_call. Sends nothing. */
export function AttackBench() {
  const [results, setResults] = useState<Record<string, RowResult>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    setResults({});
    try {
      await runAll(browserRpc(), (r) => setResults((prev) => ({ ...prev, [r.row.id]: r })));
    } catch (caught) {
      setError(caught instanceof NetworkError ? NETWORK : caught instanceof Error ? caught.message : NETWORK);
    } finally {
      setBusy(false);
    }
  }

  const done = Object.values(results);
  const counted = done.filter((r) => r.counts).length;

  return (
    <section className="min-w-0 max-w-full">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void run()}
          disabled={busy}
          className="h-10 rounded-lg bg-action px-4 text-sm font-medium text-on-action disabled:opacity-60"
        >
          {busy ? "Replaying on the testnet…" : "Run all attacks"}
        </button>
        <span role="status" className="text-[13px] text-muted">
          {done.length === 0
            ? `${ROWS.length} rows · sends nothing · no wallet`
            : `${counted} of ${done.length} rows answered as aimed${done.length < ROWS.length ? " so far" : ""}`}
        </span>
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-refused">
          {error}
        </p>
      ) : null}

      {BASES.map((base) => (
        <div key={base.id} className="mt-6 rounded-xl bg-surface p-4 shadow-[inset_0_0_0_1px_var(--color-line)] sm:p-5">
          <p className="num text-[12px] text-faint">{base.escrow}</p>
          <h2 className="mt-1 text-[18px] font-medium tracking-[-0.02em] text-ink">{base.title}</h2>
          <p className="num mt-1 text-[12px] break-all text-faint" title={base.tx}>
            recorded and accepted: <span className="sm:hidden">{short(base.tx)}</span>
            <span className="hidden sm:inline">{base.tx}</span>
          </p>
          <ol className="mt-4 grid gap-2">
            {ROWS.filter((row) => row.base === base.id).map((row) => {
              const r = results[row.id];
              const got = r ? (r.outcome.kind === "accepted" ? "accepted" : r.outcome.error) : null;
              const tone = !r ? "bg-held-soft text-held" : got === "accepted" ? "bg-paid-soft text-paid" : "bg-refused-soft text-refused";
              return (
                <li key={row.id} className="grid min-w-0 gap-1 rounded-lg bg-canvas px-3 py-2.5">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="min-w-0 flex-1 text-[14px] text-ink">{row.change}</span>
                    <span className="num text-[12px] text-faint">aims at {row.expect}</span>
                    <span className={`num rounded-full px-2 py-0.5 text-[11px] font-medium ${tone}`}>{got ?? "not run"}</span>
                    {r ? (
                      <span className={`text-[12px] font-medium ${r.counts ? "text-paid" : "text-refused"}`}>
                        {r.counts ? "counts" : "does not count"}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[13px] text-muted">{row.why}</p>
                  {r ? <p className="num text-[11px] text-faint">eth_call at block {r.block.toString()}</p> : null}
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </section>
  );
}
