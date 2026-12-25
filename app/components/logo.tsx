import { cn } from "@/lib/utils";

/** The name with its mark: five voice bars, the two tall ones making an H. Same shape as app/icon.svg. */
export default function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold text-[15px] tracking-tight text-foreground", className)}>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="h-[18px] w-[18px] shrink-0 fill-primary">
        <rect x="0" y="1" width="4" height="30" rx="2" />
        <rect x="7" y="12" width="4" height="8" rx="2" />
        <rect x="14" y="8" width="4" height="16" rx="2" />
        <rect x="21" y="12" width="4" height="8" rx="2" />
        <rect x="28" y="1" width="4" height="30" rx="2" />
      </svg>
      Hirehearsal
    </span>
  );
}
