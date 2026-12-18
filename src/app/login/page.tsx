import { LoginClient } from "@/components/auth/LoginClient";
import { isGoogleAuthConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return <LoginClient isGoogleAuthEnabled={isGoogleAuthConfigured()} />;
}
