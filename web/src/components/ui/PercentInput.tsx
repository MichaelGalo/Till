"use client";

import { useState, useRef } from "react";

interface PercentInputProps {
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  className?: string;
  id?: string;
  /** Max decimal places kept on blur (default 3 — e.g. 2.375%). */
  maxDecimals?: number;
}

function parsePercent(str: string): number {
  const n = parseFloat(String(str).replace(/[^0-9.]/g, ""));
  return isNaN(n) ? 0 : n;
}

/** Numeric input for a percentage rate, allowing precise decimals (e.g. 2.375%). */
export function PercentInput({
  value,
  onChange,
  placeholder = "0",
  className = "",
  id,
  maxDecimals = 3,
}: PercentInputProps) {
  const [raw, setRaw] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayValue =
    raw !== null ? raw : value === 0 ? "" : String(Number(value.toFixed(maxDecimals)));

  function handleFocus() {
    setRaw(value === 0 ? "" : String(value));
    setTimeout(() => inputRef.current?.select(), 0);
  }

  function handleBlur() {
    const parsed = parsePercent(raw ?? "");
    onChange(Number(parsed.toFixed(maxDecimals)));
    setRaw(null);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setRaw(e.target.value);
    // Live-update with the unrounded value; final rounding happens on blur so
    // typing "2.375" isn't fought by intermediate rounding.
    onChange(parsePercent(e.target.value));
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
        className="flex-1 min-w-0 py-1.5 pl-2.5 pr-1 bg-transparent border-none outline-none text-text text-[0.88rem] font-medium font-mono tabular-nums placeholder:text-text-muted"
      />
      <span className="pr-2.5 text-[0.8rem] font-medium text-text-muted select-none pointer-events-none">
        %
      </span>
    </div>
  );
}
