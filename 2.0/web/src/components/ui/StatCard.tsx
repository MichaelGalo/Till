import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string;
  subValue?: string;
  accent?: string;
  status?: ReactNode;
  children?: ReactNode;
}

export function StatCard({ label, value, subValue, accent, status, children }: StatCardProps) {
  return (
    <div className="bg-surface border border-border rounded-lg overflow-hidden">
      {/* Color accent stripe */}
      {accent && (
        <div className="h-[3px]" style={{ background: accent }} />
      )}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-1">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-text-muted">
            {label}
          </p>
          {status}
        </div>
        <p className="text-2xl font-bold tracking-tight font-mono tabular-nums text-text leading-none">
          {value}
        </p>
        {subValue && (
          <p className="text-[0.7rem] text-text-muted mt-1 font-mono tabular-nums">{subValue}</p>
        )}
        {children && <div className="mt-3">{children}</div>}
      </div>
    </div>
  );
}
