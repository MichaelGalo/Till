"use client";

import { useCallback } from "react";

interface SliderInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  format?: (v: number) => string;
  showBounds?: boolean;
}

export function SliderInput({
  label,
  value,
  min,
  max,
  step = 0.1,
  onChange,
  format = (v) => `${v}%`,
  showBounds = false,
}: SliderInputProps) {
  const pct = ((value - min) / (max - min)) * 100;

  const trackStyle = {
    background: `linear-gradient(to right, var(--color-accent) 0%, var(--color-accent) ${pct}%, var(--color-surface-raised) ${pct}%, var(--color-surface-raised) 100%)`,
  };

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => onChange(parseFloat(e.target.value)),
    [onChange]
  );

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-baseline">
        <label className="text-[0.8rem] font-medium text-text-secondary">{label}</label>
        <span className="text-[0.82rem] font-bold text-accent-light font-mono tabular-nums">
          {format(value)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={handleChange}
        style={trackStyle}
      />
      {showBounds && (
        <div className="flex justify-between">
          <span className="text-[0.65rem] text-text-muted">{format(min)}</span>
          <span className="text-[0.65rem] text-text-muted">{format(max)}</span>
        </div>
      )}
    </div>
  );
}
