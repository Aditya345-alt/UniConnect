import { LandingPage } from "@/components/landing/LandingPage";
import { isGoogleAuthConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return <LandingPage isGoogleAuthEnabled={isGoogleAuthConfigured()} />;
}
