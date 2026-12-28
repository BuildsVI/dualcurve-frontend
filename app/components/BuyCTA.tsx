"use client";

import { ADDRESSES, isConfigured, uniswapBuyUrl } from "@/lib/contracts";

type Props = {
  /** Amount preset (in BNB) appended to the Uniswap URL. */
  defaultAmount?: string;
  /** Visual size. */
  size?: "sm" | "md" | "lg";
  /** "ghost" = lighter border; "solid" (default) = primary green. */
  variant?: "solid" | "ghost";
  /** Optional label override. */
  label?: string;
  className?: string;
};

/**
 * "Buy DCRV" CTA used everywhere on the page. Renders ONLY the button itself —
 * no inline "pending deploy" hint, no wrapper. That keeps it cleanly alignable
 * with sibling CTAs (e.g. "Read the whitepaper") inside any flex container.
 *
 * The "pending deploy" / contract address banner is rendered separately by
 * <CABanner /> so the buttons can live in their own row.
 */
export function BuyCTA({
  defaultAmount,
  size = "md",
  variant = "solid",
  label,
  className = "",
}: Props) {
  const ready = isConfigured(ADDRESSES.token);
  const href = uniswapBuyUrl(defaultAmount);
  const text = label ?? "Buy DCRV on Uniswap ↗";

  const sizeCls =
    size === "lg"
      ? "cta-buy cta-buy--lg"
      : size === "sm"
      ? "cta-buy !py-1.5 !px-3 !text-[10px]"
      : "cta-buy";
  const variantCls = variant === "ghost" ? "cta-buy--ghost" : "";
  const finalCls = `${sizeCls} ${variantCls} ${className}`.trim();

  if (!ready) {
    return (
      <span
        aria-disabled="true"
        title="Token address pending deploy"
        className={`${finalCls} opacity-40 cursor-not-allowed`}
      >
        {text}
      </span>
    );
  }

  return (
    <a href={href} target="_blank" rel="noreferrer" className={finalCls}>
      {text}
    </a>
  );
}
