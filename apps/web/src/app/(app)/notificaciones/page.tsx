"use client";

import { Guard } from "@/components/guard";
import { NotificationList } from "@/components/notification-list";
import { PageTitle } from "@/components/ui";

export default function Notifications() {
  return (
    <Guard>
      {(me) => (
        <>
          <PageTitle title="Avisos" />
          <NotificationList me={me.id} />
        </>
      )}
    </Guard>
  );
}
