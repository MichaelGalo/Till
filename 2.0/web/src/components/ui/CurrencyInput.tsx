"use client";

import { useState, useRef } from "react";
import { parseCurrency, formatWithCommas } from "@/lib/format";

interface CurrencyInputProps {
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  suffix?: string;
  className?: string;
  id?: string;
}

export function CurrencyInput({
  value,
  onChange,
  placeholder = "0",
  suffix,
  className = "",
  id,
}: CurrencyInputProps) {
  const [raw, setRaw] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayValue = raw !== null ? raw : (value === 0 ? "" : formatWithCommas(value));

  function handleFocus() {
    setRaw(value === 0 ? "" : String(value));
    setTimeout(() => inputRef.current?.select(), 0);
  }

  function handleBlur() {
    const parsed = parseCurrency(raw ?? "");
    onChange(isNaN(parsed) ? 0 : parsed);
    setRaw(null);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setRaw(e.target.value);
    const parsed = parseCurrency(e.target.value);
    if (!isNaN(parsed)) onChange(parsed);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") inputRef.current?.blur();
  }

  return (
    <div
      className={[
        "flex items-center bg-surface-raised border border-border rounded-md transition-colors",
        "focus-within:border-accent focus-within:shadow-[0_0_0_2px_var(--accent-dim)]",
        className,
      ].join(" ")}
    >
      <span className="pl-2.5 pr-1 text-[0.8rem] font-medium text-text-muted select-none pointer-events-none">
        $
      </span>
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="decimal"
        value={displayValue}
        placeholder={placeholder}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        className="flex-1 min-w-0 py-1.5 pr-2.5 bg-transparent border-none outline-none text-text text-[0.88rem] font-medium font-mono tabular-nums placeholder:text-text-muted"
      />
      {suffix && (
        <span className="pr-2.5 text-[0.78rem] text-text-muted select-none pointer-events-none">
          {suffix}
        </span>
      )}
    </div>
  );
}
