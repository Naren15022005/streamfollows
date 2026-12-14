import Link from "next/link";
import { Account } from "./app-nav";
import { Logo } from "./logo";

const LINKS = [
  ["/como-funciona", "Cómo funciona"],
  ["/comunidades", "Comunidades"],
];

export function SiteHeader() {
  return (
    <header>
      <nav aria-label="Principal" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4">
        <div className="flex h-16 items-center sm:h-20"><Logo /></div>
        <ul className="order-last flex w-full gap-6 pb-2 sm:order-none sm:w-auto sm:pb-0">
          {LINKS.map(([href, label]) => (
            <li key={href}><Link href={href} className="text-sm text-muted hover:text-ink">{label}</Link></li>
          ))}
        </ul>
        <div className="ml-auto"><Account /></div>
      </nav>
    </header>
  );
}
