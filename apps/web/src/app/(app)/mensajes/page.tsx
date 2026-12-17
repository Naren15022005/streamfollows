"use client";

import { Guard } from "@/components/guard";
import { Inbox } from "@/components/messages";
import { PageTitle } from "@/components/ui";

export default function MessagesPage() {
  return (
    <Guard>
      {(me) => (
        <>
          <PageTitle title="Mensajes" />
          <Inbox me={me} />
        </>
      )}
    </Guard>
  );
}
