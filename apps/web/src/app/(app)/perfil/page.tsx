"use client";

import { Guard } from "@/components/guard";
import { ProfileView } from "@/components/profile-view";

export default function MyProfile() {
  return <Guard>{(me) => <ProfileView user={me} />}</Guard>;
}
