"use client";

interface Option<T extends string> {
  value: T;
  label: string;
}

interface SegmentedToggleProps<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
}: SegmentedToggleProps<T>) {
  return (
    <div className="flex gap-0.5 bg-surface-raised border border-border rounded-md p-0.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={[
            "flex-1 px-3 py-1.5 text-[0.75rem] font-medium rounded transition-colors",
            value === opt.value
              ? "bg-surface-hover text-text"
              : "text-text-muted hover:text-text-secondary",
          ].join(" ")}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
