import { permanentRedirect } from "next/navigation";

export default function LegacyStudioPayoutsRedirect() {
  permanentRedirect("/my?tab=host");
}
