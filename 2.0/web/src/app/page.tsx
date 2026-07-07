import Link from "next/link";

const TOOLS = [
  {
    title: "Net Worth",
    href: "/tools/net-worth",
    description: "Track assets across sinking funds, investments, tax-advantaged accounts, personal assets, and home equity.",
    accent: "#20d9a0",
    icon: "◈",
    tags: ["Assets", "Liabilities", "Equity"],
  },
  {
    title: "Debt Payoff",
    href: "/tools/debt-payoff",
    description: "Amortize up to 3 debts simultaneously. Compare payoff timelines and see total interest cost.",
    accent: "#6366f1",
    icon: "◎",
    tags: ["Amortization", "APR", "Timeline"],
  },
  {
    title: "Coast FIRE",
    href: "/tools/coast-fire",
    description: "Calculate your coast number across multiple retirement ages. See when you can stop contributing.",
    accent: "#f59e0b",
    icon: "◉",
    tags: ["Retirement", "Portfolio", "Projections"],
  },
  {
    title: "Budget",
    href: "/tools/budget",
    description: "50/30/20 income tracker across 15 categories. Compare spending to benchmarks with real-time status.",
    accent: "#a78bfa",
    icon: "◐",
    tags: ["50/30/20", "Categories", "Benchmarks"],
  },
];

export default function HomePage() {
  return (
    <div className="p-8 max-w-5xl">
      {/* Page header */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-text leading-tight">
          Tools
        </h1>
        <p className="mt-2 text-text-secondary text-[0.92rem]">
          Personal finance calculators. All computation runs in your browser — no data leaves your device.
        </p>
      </div>

      {/* Tool grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {TOOLS.map((tool) => (
          <Link
            key={tool.href}
            href={tool.href}
            className={[
              "group relative flex flex-col bg-surface border border-border rounded-lg overflow-hidden",
              "transition-colors hover:border-border hover:bg-surface-hover",
            ].join(" ")}
          >
            {/* Top accent stripe */}
            <div className="h-[3px]" style={{ background: tool.accent }} />

            <div className="flex-1 p-5">
              {/* Icon + title */}
              <div className="flex items-center gap-2.5 mb-3">
                <span
                  className="text-lg font-mono leading-none"
                  style={{ color: tool.accent }}
                >
                  {tool.icon}
                </span>
                <h2 className="font-semibold text-text text-[1rem] tracking-tight leading-none group-hover:text-accent-light transition-colors">
                  {tool.title}
                </h2>
              </div>

              {/* Description */}
              <p className="text-[0.82rem] text-text-secondary leading-relaxed mb-4">
                {tool.description}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5">
                {tool.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded text-[0.65rem] font-medium font-mono text-text-muted bg-surface-raised border border-border-subtle"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Arrow */}
            <div className="px-5 pb-4 flex justify-end">
              <span className="text-text-muted group-hover:text-accent-light text-sm transition-colors">
                →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
