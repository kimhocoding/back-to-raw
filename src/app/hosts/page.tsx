import { permanentRedirect } from "next/navigation";

export default function LegacyHostsRedirect() {
  permanentRedirect("/explore");
}
