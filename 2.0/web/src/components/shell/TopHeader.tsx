import type { ReactNode } from "react";

interface TopHeaderProps {
  right?: ReactNode;
}

export function TopHeader({ right }: TopHeaderProps) {
  return (
    <header
      className="sticky top-0 z-20 flex items-center justify-between gap-4 px-6 border-b border-border bg-surface/90 backdrop-blur-sm"
      style={{ height: "var(--header-h)" }}
    >
      <div>
        <p className="text-[1.1rem] font-bold tracking-tight text-text leading-none">
          Financial Dashboard
        </p>
        <p className="text-[0.62rem] font-medium uppercase tracking-widest text-text-muted mt-0.5">
          Personal Finance Tools
        </p>
      </div>
      {right && <div className="flex items-center gap-3 shrink-0">{right}</div>}
    </header>
  );
}
