import { Suspense } from "react";
import { Account, ActiveNav, NavLinks, RailFooter } from "@/components/app-nav";
import { CommentsModal } from "@/components/comments-modal";
import { ConsentGate } from "@/components/consent-gate";
import { PendingNotice } from "@/components/pending";
import { LoadError } from "@/components/load-error";
import { Logo } from "@/components/logo";
import { RailToggle } from "@/components/rail-toggle";
import { Sidebar } from "@/components/sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-canvas min-h-screen">
      <header className="sticky top-0 z-30 h-14 border-b border-ink/10 bg-canvas">
        <div className="mx-auto flex h-full max-w-[100rem] items-center justify-between gap-3 px-4 xl:px-6">
          <div className="xl:hidden">
            <Logo />
          </div>
          <RailToggle />
          <Suspense>
            <Account />
          </Suspense>
        </div>
      </header>

      <div className="mx-auto flex max-w-[100rem] justify-center md:gap-8 md:px-4 xl:justify-between xl:gap-16 xl:px-6">
        <div className="app-rail sticky top-14 hidden h-[calc(100vh-3.5rem)] w-20 shrink-0 flex-col gap-3 overflow-y-auto py-3 md:flex xl:w-64">
          <div className="flex flex-col p-2">
            <nav aria-label="Principal">
              <Suspense fallback={<NavLinks rail />}>
                <ActiveNav rail />
              </Suspense>
            </nav>
          </div>
          <Suspense>
            <RailFooter />
          </Suspense>
        </div>

        <div className="app-column min-w-0 max-w-[38rem] flex-1">
          <main className="flex min-h-[calc(100vh-3.5rem)] flex-col gap-3 px-3 pb-24 pt-3 md:px-0 md:pb-10">
            <LoadError>
              <PendingNotice />
              <ConsentGate>{children}</ConsentGate>
            </LoadError>
          </main>
        </div>

        <aside aria-label="Sugerencias" className="app-aside sticky top-14 hidden h-[calc(100vh-3.5rem)] w-80 shrink-0 overflow-y-auto py-3 lg:block xl:w-72">
          <Suspense>
            <Sidebar />
          </Suspense>
        </aside>
      </div>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 bg-bg px-2 shadow-[0_-1px_6px_rgb(15_20_25/0.07)] md:hidden">
        <Suspense fallback={<NavLinks />}>
          <ActiveNav />
        </Suspense>
      </nav>

      <Suspense>
        <CommentsModal />
      </Suspense>
    </div>
  );
}
