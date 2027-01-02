import { permanentRedirect } from "next/navigation";

export default function PartnerRedirectPage() {
  permanentRedirect("/pricing");
}
