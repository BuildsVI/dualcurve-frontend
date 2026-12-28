import type { ReactNode } from "react";

type Props = {
  id?: string;
  title: string;
  /** Right-side meta (e.g. count, badge) */
  meta?: ReactNode;
  /** Single-char marker color */
  markerClass?: string;
  children: ReactNode;
};

/** Standard "// SECTION ─────" header used everywhere on the page. */
export function Section({ id, title, meta, markerClass, children }: Props) {
  return (
    <section id={id} className="scroll-mt-20 py-10 sm:py-14">
      <div className="flex items-baseline gap-3 mb-5">
        <span className={`text-text-muted`}>{markerClass ? <span className={markerClass}>■</span> : "//"}</span>
        <h2 className="text-xs uppercase tracking-wider text-text">{title}</h2>
        <div className="flex-1 border-t border-dashed border-border" />
        {meta ? <div className="text-[10px] uppercase tracking-wider text-text-secondary">{meta}</div> : null}
      </div>
      {children}
    </section>
  );
}
