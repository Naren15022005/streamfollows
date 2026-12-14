"use client";

import Link from "next/link";
import { useCommunity } from "@/components/community-shell";
import { Avatar } from "@/components/ui";

export default function Members() {
  const { db, community } = useCommunity();
  if (!community) return null;
  return (
    <ul className="-mx-4 divide-y divide-line">
      {db.users.filter((u) => community.memberIds.includes(u.id)).map((u) => (
        <li key={u.id}>
          <Link href={`/u/${u.handle}`} className="flex items-center gap-3 p-4 hover:bg-subtle">
            <Avatar name={u.name} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{u.name}</span>
              <span className="block truncate text-xs text-muted">@{u.handle}</span>
            </span>
            {u.id === community.ownerId && <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs text-accent">Fundador</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
