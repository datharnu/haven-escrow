import { AttackBench } from "@/components/attack-bench";

export const metadata = { title: "Try to break it · Haven Escrow" };

export default function AttackPage() {
  return (
    <main className="mx-auto w-full max-w-[1120px] px-5 pt-8 pb-24">
      <h1 className="text-[28px] leading-snug font-medium tracking-[-0.03em] text-ink">
        Try to break it. <span className="serif text-muted">No wallet needed.</span>
      </h1>
      <p className="mt-3 max-w-[70ch] text-[15px] text-muted">
        Each group starts from a call the testnet really accepted. The page replays it with <span className="num">eth_call</span>{" "}
        against the chain state of the block just before it ran, and changes one thing per row. A row counts only if the
        contract answers with the outcome the row aims at. Every call is read-only: nothing is signed or sent.
      </p>
      <p className="mt-2 max-w-[70ch] text-[13px] text-faint">
        What this page can&apos;t show: it simulates calls, so the QoreChain node&apos;s own refusals before broadcast (a
        classical key with no open EVM window, or a classical window request) are shown by the recorded attempts on{" "}
        <a href="/record" className="underline">/record</a> instead. It needs the testnet RPC to serve past blocks; if
        it can&apos;t reach the testnet, it says so and counts nothing.
      </p>
      <div className="mt-6">
        <AttackBench />
      </div>
    </main>
  );
}
