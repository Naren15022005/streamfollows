import { PLATFORMS, type Platform } from "@/lib/types";

export function PlatformTag({ platform }: { platform: Platform }) {
  const p = PLATFORMS[platform];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5 text-xs font-medium">
      <span aria-hidden className="size-2 rounded-full" style={{ background: p.color }} />
      {p.label}
    </span>
  );
}
