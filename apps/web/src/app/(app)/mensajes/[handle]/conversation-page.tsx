"use client";

import { Guard } from "@/components/guard";
import { ConversationView } from "@/components/messages";

export function ConversationPage() {
  return <Guard>{(me) => <ConversationView me={me} />}</Guard>;
}
