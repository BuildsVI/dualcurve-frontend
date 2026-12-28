"use client";

import { useAccount, useChainId, useSwitchChain } from "wagmi";
import { bsc, bscTestnet } from "wagmi/chains";

const SUPPORTED = new Set<number>([bsc.id, bscTestnet.id]);

export function NetworkGuard() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain, isPending } = useSwitchChain();
  if (!isConnected || SUPPORTED.has(chainId)) return null;
  return (
    <div className="border-b border-warn/40 bg-warn/[0.04]">
      <div className="mx-auto max-w-[1200px] px-5 py-2 flex items-center justify-between gap-3 text-xs">
        <span className="text-warn">
          ⚠ wrong network · dualcurve runs on BNB Chain only
        </span>
        <button
          type="button"
          disabled={isPending}
          onClick={() => switchChain({ chainId: bsc.id })}
          className="btn !py-1 !px-2 text-[10px]"
        >
          [ {isPending ? "switching…" : "switch to bnb"} ]
        </button>
      </div>
    </div>
  );
}
