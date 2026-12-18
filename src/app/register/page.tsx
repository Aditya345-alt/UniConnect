import { RegisterClient } from "@/components/auth/RegisterClient";
import { isGoogleAuthConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function RegisterPage() {
  return <RegisterClient isGoogleAuthEnabled={isGoogleAuthConfigured()} />;
}
