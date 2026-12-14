import { Suspense } from "react";
import { Account, ActiveNav, NavLinks, RailAccount, RailLogo } from "@/components/app-nav";
import { LoadError } from "@/components/load-error";
import { Logo } from "@/components/logo";
import { Sidebar } from "@/components/sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-[78rem] justify-center">
      <header className="sticky top-0 hidden h-[calc(100vh-1.75rem)] w-20 shrink-0 flex-col p-2 md:flex xl:w-64">
        <RailLogo />
        <nav aria-label="Principal" className="mt-4">
          <Suspense fallback={<NavLinks rail />}>
            <ActiveNav rail />
          </Suspense>
        </nav>
        <RailAccount />
      </header>

      <div className="min-w-0 max-w-[40rem] flex-1 border-line md:border-x">
        <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-bg px-4 md:hidden">
          <Logo />
          <Account />
        </div>
        <main className="px-4 pb-24 md:pb-10">
          <LoadError>{children}</LoadError>
        </main>
      </div>

      <aside aria-label="Sugerencias" className="sticky top-0 hidden h-screen w-80 shrink-0 overflow-y-auto p-4 lg:block">
        <Sidebar />
      </aside>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg px-2 md:hidden">
        <Suspense fallback={<NavLinks />}>
          <ActiveNav />
        </Suspense>
      </nav>
    </div>
  );
}
