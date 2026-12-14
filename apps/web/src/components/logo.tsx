import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
      <span aria-hidden className="grid size-6 place-items-center rounded-md bg-ink">
        <span className="size-2 rounded-full bg-white" />
      </span>
      Stream Follows
    </Link>
  );
}
