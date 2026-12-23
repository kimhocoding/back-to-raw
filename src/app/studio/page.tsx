import { permanentRedirect } from "next/navigation";

export default function LegacyStudioRedirect() {
  permanentRedirect("/my?tab=host");
}
