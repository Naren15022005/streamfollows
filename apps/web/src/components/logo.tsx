import Link from "next/link";

/** `compact` oculta el nombre cuando la columna es estrecha. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" aria-label="Stream Follows" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink">
        <span className="size-2 rounded-full bg-white" />
      </span>
      <span className={compact ? "hidden xl:inline" : ""}>Stream Follows</span>
    </Link>
  );
}
