import type { ReactNode } from "react";
import { TopHeader } from "./TopHeader";
import { SideNav } from "./SideNav";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex flex-col min-h-dvh">
      <TopHeader />
      <div className="flex flex-1 items-start">
        <SideNav />
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
