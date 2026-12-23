import { permanentRedirect } from "next/navigation";

export default function LegacyStudioProfileRedirect() {
  permanentRedirect("/my?tab=host");
}
