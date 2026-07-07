type PillVariant = "positive" | "negative" | "accent" | "neutral" | "amber";

const STYLES: Record<PillVariant, string> = {
  positive: "bg-[var(--positive-dim)] border-[var(--positive-ring)] text-positive",
  negative: "bg-[var(--negative-dim)] border-[var(--negative-ring)] text-negative",
  accent:   "bg-[var(--accent-dim)] border-accent/25 text-accent-light",
  amber:    "bg-[var(--amber-dim)] border-amber/30 text-amber",
  neutral:  "bg-surface-raised border-border text-text-secondary",
};

interface StatusPillProps {
  variant?: PillVariant;
  children: React.ReactNode;
  size?: "sm" | "md";
}

export function StatusPill({ variant = "neutral", children, size = "md" }: StatusPillProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border font-semibold font-mono tabular-nums whitespace-nowrap",
        size === "sm" ? "px-2.5 py-0.5 text-[0.68rem]" : "px-3.5 py-1 text-[0.75rem]",
        STYLES[variant],
      ].join(" ")}
    >
      {children}
    </span>
  );
}
