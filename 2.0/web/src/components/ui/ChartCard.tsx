import type { ReactNode } from "react";

interface ChartCardProps {
  title: string;
  description?: string;
  headerRight?: ReactNode;
  children: ReactNode;
  height?: number;
}

export function ChartCard({ title, description, headerRight, children, height = 280 }: ChartCardProps) {
  return (
    <div className="bg-surface border border-border rounded-lg p-5">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <p className="font-semibold text-text tracking-tight leading-none">{title}</p>
          {description && (
            <p className="text-[0.7rem] text-text-muted mt-1">{description}</p>
          )}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>
      <div style={{ position: "relative", height: `${height}px` }}>
        {children}
      </div>
    </div>
  );
}
