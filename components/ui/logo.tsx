import { cn } from "@/lib/utils";
import appConfig from "@/app.config";

/**
 * Hatch brand mark — a bespoke inline-SVG logomark. The motif is a "hatching":
 * a funnel of applicants (the two converging arcs) narrows to a single hire that
 * sprouts upward as a small star/spark — a candidate pipeline that hatches a
 * great hire. Electric-indigo → violet gradient. No external image; the setup
 * can drop a real file at public/logo.svg and swap the tile.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("h-8 w-8 shrink-0", className)}
      aria-hidden
      fill="none"
    >
      <defs>
        <linearGradient id="hatch-mark" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="oklch(60% 0.18 262)" />
          <stop offset="1" stopColor="oklch(50% 0.2 290)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#hatch-mark)" />
      {/* The funnel — two arcs cupping the candidate pool, narrowing downward. */}
      <path
        d="M8.5 11 C12 19, 20 19, 23.5 11"
        stroke="#fff"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* The hatch line — a cracked-shell zigzag across the funnel mouth. */}
      <path
        d="M9.5 11.6 L12 10 L14.5 11.6 L17.5 10 L20 11.6 L22.5 10"
        stroke="#fff"
        strokeOpacity="0.7"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* The hire that sprouts — a small upward spark/star. */}
      <path
        d="M16 14.5 L16 24 M16 24 L13 21.5 M16 24 L19 21.5"
        stroke="#fff"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M16 13.6 l0.7 1.6 1.6 0.2 -1.2 1.1 0.3 1.6 -1.4 -0.8 -1.4 0.8 0.3 -1.6 -1.2 -1.1 1.6 -0.2 z"
        fill="#fff"
      />
    </svg>
  );
}

export function Logo({
  className,
  withWordmark = true,
  withChevron = false,
  onDark = false,
}: {
  className?: string;
  withWordmark?: boolean;
  /** Render a small chevron after the wordmark (matches the sidebar header). */
  withChevron?: boolean;
  /** Use a light wordmark on a dark surface (e.g. the auth brand panel). */
  onDark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="h-8 w-8 shadow-pill" />
      {withWordmark && (
        <span className="inline-flex items-center gap-1.5">
          <span
            className={cn(
              "whitespace-nowrap font-display text-[17px] font-bold tracking-[-0.02em]",
              onDark ? "text-white" : "text-foreground",
            )}
          >
            {appConfig.name}
          </span>
          {withChevron && (
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-muted-foreground" aria-hidden>
              <path d="M5 6l3 3 3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          )}
        </span>
      )}
    </span>
  );
}
