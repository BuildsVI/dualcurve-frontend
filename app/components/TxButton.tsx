"use client";

import { useEffect, type ReactNode } from "react";
import { useAccount, useChainId, useWaitForTransactionReceipt } from "wagmi";
import { useQueryClient } from "@tanstack/react-query";
import { basescanTx } from "@/lib/format";

type Variant = "primary" | "secondary" | "danger";

type Props = {
  label: ReactNode;
  pendingLabel?: ReactNode;
  successLabel?: ReactNode;
  onClick: () => void;
  hash?: `0x${string}` | undefined;
  isPending?: boolean;
  error?: { message?: string } | null | undefined;
  disabled?: boolean;
  variant?: Variant;
  hideTxLink?: boolean;
  className?: string;
};

export function TxButton({
  label,
  pendingLabel,
  successLabel = "ok",
  onClick,
  hash,
  isPending,
  error,
  disabled,
  variant = "primary",
  hideTxLink = false,
  className = "",
}: Props) {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const qc = useQueryClient();

  const { isLoading: confirming, isSuccess, isError, error: receiptErr } =
    useWaitForTransactionReceipt({ hash });

  useEffect(() => {
    if (isSuccess) void qc.invalidateQueries();
  }, [isSuccess, qc]);

  const cls =
    variant === "primary" ? "btn-primary" : variant === "danger" ? "btn-danger" : "btn-secondary";
  const busy = isPending || confirming;
  const text = isPending
    ? pendingLabel ?? "confirm in wallet…"
    : confirming
    ? "confirming…"
    : isSuccess
    ? successLabel
    : label;
  const finalDisabled = !isConnected || busy || disabled;

  const errMsg = error?.message ?? (isError ? receiptErr?.message : undefined);

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <button
        type="button"
        disabled={finalDisabled}
        onClick={onClick}
        className={cls}
        aria-busy={busy}
      >
        <span className="text-text-muted">[</span>
        {busy ? <Spinner /> : null}
        <span>{text}</span>
        <span className="text-text-muted">]</span>
      </button>

      {hash && !hideTxLink ? (
        <a
          href={basescanTx(hash, chainId)}
          target="_blank"
          rel="noreferrer"
          className="text-[10px] text-text-muted hover:text-text mono break-all"
        >
          {isSuccess ? "✓ " : "→ "}
          {hash.slice(0, 10)}…{hash.slice(-6)}
        </a>
      ) : null}

      {errMsg ? (
        <p className="text-[10px] text-danger leading-tight font-mono">
          ✗ {prettifyError(errMsg)}
        </p>
      ) : null}
    </div>
  );
}

function prettifyError(msg: string): string {
  const first = msg.split("\n")[0] ?? msg;
  return first.length > 140 ? `${first.slice(0, 140)}…` : first;
}

function Spinner() {
  return (
    <span aria-hidden className="inline-block w-2.5 h-2.5 border border-current border-t-transparent rounded-full animate-spin" />
  );
}
