import { Suspense } from "react";
import { Account, ActiveNav, MyCommunities, NavLinks } from "@/components/app-nav";
import { LoadError } from "@/components/load-error";
import { Logo } from "@/components/logo";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const nav = (
    <Suspense fallback={<NavLinks />}>
      <ActiveNav />
    </Suspense>
  );
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line bg-bg px-4 lg:px-6">
        <Logo />
        <Account />
      </header>
      <div className="mx-auto flex max-w-6xl">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 overflow-y-auto border-r border-line p-3 lg:block">
          <nav aria-label="Principal">{nav}</nav>
          <MyCommunities />
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 pb-24 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-2xl">
            <LoadError />
            {children}
          </div>
        </main>
      </div>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 border-t border-line bg-bg p-1 lg:hidden">{nav}</nav>
    </div>
  );
}
