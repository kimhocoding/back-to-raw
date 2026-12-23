import { permanentRedirect } from "next/navigation";

export default function LegacyStudioNewRedirect() {
  permanentRedirect("/new");
}
