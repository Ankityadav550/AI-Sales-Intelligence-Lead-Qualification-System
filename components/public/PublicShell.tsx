import type { ReactNode } from "react";
import { PublicFooter } from "./PublicFooter";
import { PublicNavbar } from "./PublicNavbar";

export const PUBLIC_CONTAINER =
  "mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-10";

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#0B0D12] text-foreground">
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}
