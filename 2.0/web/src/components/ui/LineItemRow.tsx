"use client";

import { CurrencyInput } from "./CurrencyInput";

interface LineItemRowProps {
  name: string;
  amount: number;
  onNameChange: (name: string) => void;
  onAmountChange: (amount: number) => void;
  onRemove: () => void;
  namePlaceholder?: string;
}

export function LineItemRow({
  name,
  amount,
  onNameChange,
  onAmountChange,
  onRemove,
  namePlaceholder = "Item name",
}: LineItemRowProps) {
  return (
    <div className="flex items-center gap-2 py-1.5 border-b border-border-subtle last:border-none">
      <input
        type="text"
        value={name}
        placeholder={namePlaceholder}
        onChange={(e) => onNameChange(e.target.value)}
        className={[
          "flex-1 min-w-0 px-2 py-1.5 text-[0.82rem] text-text bg-transparent border border-transparent rounded-md outline-none transition-colors",
          "placeholder:text-text-muted",
          "hover:bg-surface-raised hover:border-border-subtle",
          "focus:bg-surface-raised focus:border-accent focus:shadow-[0_0_0_2px_var(--accent-dim)]",
        ].join(" ")}
      />
      <div className="w-32 shrink-0">
        <CurrencyInput value={amount} onChange={onAmountChange} />
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove item"
        className={[
          "w-6 h-6 shrink-0 flex items-center justify-center rounded text-text-muted",
          "hover:bg-[var(--negative-dim)] hover:text-negative transition-colors",
        ].join(" ")}
      >
        ×
      </button>
    </div>
  );
}
