"use client";

import { anyConfigured } from "@/lib/contracts";

export function ConfigBanner() {
  if (anyConfigured()) return null;
  return (
    <div className="border-b border-accent-primary/40 bg-accent-primary/[0.04]">
      <div className="mx-auto max-w-[1200px] px-5 py-2 flex items-center gap-3 text-xs">
        <span className="badge-small">PREVIEW</span>
        <span className="text-text-secondary">
          contracts not configured yet · fill <code className="text-text">.env.local</code> after deploy.
          all values shown are placeholders.
        </span>
      </div>
    </div>
  );
}
