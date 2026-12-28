"use client";

import { useState } from "react";
import { useEnsName } from "wagmi";
import { mainnet } from "wagmi/chains";
import { truncateAddress } from "@/lib/format";

type Props = {
  address: `0x${string}` | string | undefined;
  ens?: boolean;
  copyable?: boolean;
  className?: string;
};

export function AddressDisplay({ address, ens = true, copyable = true, className = "" }: Props) {
  const [copied, setCopied] = useState(false);

  const { data: ensName } = useEnsName({
    address: ens && address ? (address as `0x${string}`) : undefined,
    chainId: mainnet.id,
    query: { enabled: Boolean(ens && address) },
  });

  if (!address) return <span className="text-text-muted">—</span>;
  const label = ensName ?? truncateAddress(address, 6, 4);

  const onCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1000);
    } catch {
      /* */
    }
  };

  return (
    <span className={`inline-flex items-center gap-2 mono ${className}`}>
      <span className="text-text">{label}</span>
      {copyable ? (
        <button
          type="button"
          onClick={onCopy}
          className="text-text-muted hover:text-text"
          aria-label="Copy address"
          title={copied ? "copied" : "copy"}
        >
          {copied ? "✓" : "⧉"}
        </button>
      ) : null}
    </span>
  );
}
