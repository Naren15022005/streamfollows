import { Suspense } from "react";
import { Logo } from "./logo";
import { SiteAccount } from "./site-account";
import { ActiveSiteLinks, SiteLinks } from "./site-links";

export function SiteHeader() {
  return (
    <header>
      <nav aria-label="Principal" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4">
        <div className="flex h-16 items-center sm:h-20"><Logo /></div>
        <Suspense fallback={<SiteLinks />}>
          <ActiveSiteLinks />
        </Suspense>
        <div className="ml-auto"><SiteAccount /></div>
      </nav>
    </header>
  );
}
