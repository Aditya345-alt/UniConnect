import { NextResponse } from "next/server";
import { getGoogleCallbackUrl, isGoogleAuthConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      googleEnabled: isGoogleAuthConfigured(),
      callbackPath: "/api/auth/callback/google",
      callbackUrl: getGoogleCallbackUrl(),
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
