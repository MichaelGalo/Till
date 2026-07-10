import type { ReactNode } from "react";
import { StatusPill } from "./StatusPill";
import type { ComponentProps } from "react";

type PillVariant = ComponentProps<typeof StatusPill>["variant"];

interface BannerProps {
  title: string;
  subtitle?: string;
  pillText?: string;
  pillVariant?: PillVariant;
  right?: ReactNode;
}

export function Banner({ title, subtitle, pillText, pillVariant = "neutral", right }: BannerProps) {
  return (
    <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-border bg-surface-raised/50">
      <div className="flex items-center gap-3 min-w-0">
        <div className="min-w-0">
          <p className="font-semibold text-text leading-none tracking-tight">{title}</p>
          {subtitle && (
            <p className="text-[0.7rem] text-text-muted mt-1">{subtitle}</p>
          )}
        </div>
        {pillText && (
          <StatusPill variant={pillVariant}>{pillText}</StatusPill>
        )}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
