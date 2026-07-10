"use client";

type CheckboxVariant = "plan" | "done";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  variant?: CheckboxVariant;
  "aria-label"?: string;
  disabled?: boolean;
}

// "plan" uses the accent color, "done" uses the positive (green) color.
const CHECKED_STYLES: Record<CheckboxVariant, string> = {
  plan: "bg-accent border-accent text-white",
  done: "bg-positive border-positive text-[#09090f]",
};

export function Checkbox({
  checked,
  onChange,
  variant = "plan",
  disabled = false,
  "aria-label": ariaLabel,
}: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={[
        "inline-flex items-center justify-center w-[18px] h-[18px] rounded-[5px] border transition-colors shrink-0",
        "focus:outline-none focus-visible:shadow-[0_0_0_2px_var(--accent-dim)]",
        disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
        checked
          ? CHECKED_STYLES[variant]
          : "bg-surface-raised border-border hover:border-text-muted",
      ].join(" ")}
    >
      {checked && (
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path
            d="M2.5 6.2l2.2 2.3L9.5 3.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
