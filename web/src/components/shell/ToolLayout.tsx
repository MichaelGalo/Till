import type { ReactNode } from "react";

interface ToolLayoutProps {
  sidebar: ReactNode;
  children: ReactNode;
}

export function ToolLayout({ sidebar, children }: ToolLayoutProps) {
  return (
    <div className="flex flex-1 items-start">
      {/* Tool input sidebar */}
      <aside
        className="shrink-0 bg-surface border-r border-border overflow-y-auto overflow-x-hidden scrollbar-thin"
        style={{
          width: "300px",
          height: "calc(100dvh - var(--header-h))",
          position: "sticky",
          top: "var(--header-h)",
        }}
      >
        {sidebar}
      </aside>

      {/* Tool content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {children}
      </div>
    </div>
  );
}

/** Reusable sidebar section wrapper */
export function SideSection({
  label,
  children,
  last = false,
}: {
  label: string;
  children: ReactNode;
  last?: boolean;
}) {
  return (
    <section
      className={["px-4 py-4", last ? "" : "border-b border-border-subtle"].join(" ")}
    >
      <h2 className="text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-text-muted mb-3">
        {label}
      </h2>
      {children}
    </section>
  );
}

/** Label + input field pair inside a sidebar section */
export function FieldRow({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={["mb-3 last:mb-0", className].join(" ")}>
      <label className="block text-[0.78rem] font-medium text-text-secondary mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}
