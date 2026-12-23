import { permanentRedirect } from "next/navigation";

export default function LegacySessionsRedirect() {
  permanentRedirect("/explore");
}
