import { cn } from "@/lib/utils";

/**
 * Candidate avatar — pure SVG initials on a deterministic indigo-family tint.
 * NO photos anywhere in this kit; identity is always the initials chip.
 */
function hashHue(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360;
  // Keep within a cool indigo→violet→teal arc so avatars feel on-brand.
  return 220 + (h % 120);
}

export function initialsOf(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function Avatar({
  name,
  size = 36,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const hue = hashHue(name);
  const initials = initialsOf(name);
  return (
    <span
      className={cn("grid shrink-0 place-items-center rounded-full font-semibold text-white", className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        backgroundImage: `linear-gradient(140deg, oklch(60% 0.15 ${hue}) 0%, oklch(50% 0.18 ${hue + 24}) 100%)`,
      }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
