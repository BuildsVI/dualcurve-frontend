"use client";

import { useState } from "react";
import Link from "next/link";
import { useChainId } from "wagmi";
import { ADDRESSES, isConfigured } from "@/lib/contracts";
import { basescanAddress, truncateAddress } from "@/lib/format";

/**
 * Contract address banner placed directly below the hero CTAs.
 *
 * Two states:
 *   - pending (no token address configured) → a subtle placeholder line
 *     that signals deploy is still upcoming.
 *   - live (NEXT_PUBLIC_TOKEN_ADDRESS set) → a compact pill with the CA in
 *     mono, a one-click copy button, and a BscScan link. This is the
 *     "official CA" reference that holders share publicly.
 */
export function CABanner() {
  const [copied, setCopied] = useState(false);
  const chainId = useChainId();
  const ready = isConfigured(ADDRESSES.token);

  if (!ready) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-2 border border-dashed border-border">
        <span className="text-[10px] uppercase tracking-wider text-text-muted">CA</span>
        <span className="text-[10px] uppercase tracking-wider text-text-muted">
          // pending deploy
        </span>
      </div>
    );
  }

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(ADDRESSES.token);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* */
    }
  };

  return (
    <div className="inline-flex items-center gap-2 px-3 py-2 border border-border bg-surface">
      <span className="text-[10px] uppercase tracking-wider text-text-muted">CA</span>
      <span className="mono text-[11px] text-text">
        <span className="hidden sm:inline">{ADDRESSES.token}</span>
        <span className="sm:hidden">{truncateAddress(ADDRESSES.token)}</span>
      </span>
      <button
        type="button"
        onClick={onCopy}
        className="text-text-muted hover:text-accent-primary text-xs ml-1"
        aria-label="Copy contract address"
        title={copied ? "Copied" : "Copy"}
      >
        {copied ? "✓" : "⧉"}
      </button>
      <Link
        href={basescanAddress(ADDRESSES.token, chainId)}
        target="_blank"
        rel="noreferrer"
        className="text-text-muted hover:text-accent-primary text-[10px] uppercase tracking-wider ml-1"
      >
        ↗
      </Link>
    </div>
  );
}
