"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TOOLS = [
  { label: "Net Worth",   href: "/tools/net-worth",   desc: "Assets & liabilities" },
  { label: "Debt Payoff", href: "/tools/debt-payoff",  desc: "Amortization planner" },
  { label: "Coast FIRE",  href: "/tools/coast-fire",   desc: "Retirement projections" },
  { label: "Budget",      href: "/tools/budget",       desc: "Spending tracker" },
  { label: "Monthly Buckets", href: "/tools/monthly-buckets", desc: "Paycheck allocations" },
];

export function SideNav() {
  const pathname = usePathname();

  return (
    <nav
      className="shrink-0 border-r border-border bg-surface overflow-y-auto scrollbar-thin"
      style={{
        width: "var(--nav-w)",
        height: "calc(100dvh - var(--header-h))",
        position: "sticky",
        top: "var(--header-h)",
      }}
    >
      {/* Nav section */}
      <div className="px-3 pt-5 pb-2">
        <p className="px-2 mb-2 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-text-muted">
          Tools
        </p>
        <ul className="space-y-0.5">
          {TOOLS.map(({ label, href, desc }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={[
                    "flex flex-col px-3 py-2.5 rounded-md transition-colors text-sm leading-none",
                    active
                      ? "bg-accent/10 text-accent-light"
                      : "text-text-secondary hover:bg-surface-hover hover:text-text",
                  ].join(" ")}
                >
                  <span className="font-medium">{label}</span>
                  <span
                    className={[
                      "text-[0.68rem] mt-0.5",
                      active ? "text-accent/70" : "text-text-muted",
                    ].join(" ")}
                  >
                    {desc}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Footer */}
      <div className="absolute bottom-0 left-0 right-0 px-4 py-3 border-t border-border-subtle">
        <p className="text-[0.62rem] text-text-muted text-center leading-snug">
          For educational purposes only
          <br />
          Not financial advice
        </p>
      </div>
    </nav>
  );
}
