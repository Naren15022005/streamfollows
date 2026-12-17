"use client";

import Link from "@/components/link";
import { UserAvatar } from "@/components/media";
import { useCommunity } from "@/components/community-shell";
import { FormError, Loading } from "@/components/ui";
import { useQuery } from "@/lib/social";
import { supabase } from "@/lib/supabase";

type Row = { user: { id: string; username: string } | null };

function List({ communityId, ownerId }: { communityId: string; ownerId: string }) {
  const { data, error } = useQuery<Row[]>(`members:${communityId}`, () =>
    supabase().from("memberships").select("user:profiles!memberships_user_id_fkey(id,username)").eq("community_id", communityId).limit(200),
  );
  if (error) return <FormError error={error} />;
  if (!data) return <Loading />;
  return (
    <ul className="space-y-2">
      {data.map(({ user }) => user && (
        <li key={user.id} className="card">
          <Link href={`/u/${user.username}`} className="flex items-center gap-3 p-4 hover:bg-subtle">
            <UserAvatar userId={user.id} name={`@${user.username}`} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">@{user.username}</span>
            </span>
            {user.id === ownerId && <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs text-accent">Fundador</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Members() {
  const { community } = useCommunity();
  return community ? <List communityId={community.id} ownerId={community.ownerId} /> : null;
}
