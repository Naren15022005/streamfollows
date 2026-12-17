"use client";

import { ActivityList } from "@/components/activity-list";
import { Guard } from "@/components/guard";
import { PageTitle } from "@/components/ui";

export default function ActivityPage() {
  return (
    <Guard>
      {() => (
        <>
          <PageTitle title="Mi actividad" hint="Solo la ves tú." />
          <ActivityList />
        </>
      )}
    </Guard>
  );
}
