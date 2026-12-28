export function Skeleton({ className = "h-3 w-16" }: { className?: string }) {
  return <span className={`skeleton ${className}`} aria-hidden />;
}
