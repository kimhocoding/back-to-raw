import { permanentRedirect } from "next/navigation";

export default function LegacyStudioMembersRedirect() {
  permanentRedirect("/my?tab=host");
}
