import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const PUBLIC_API_PREFIXES = ["/api/auth", "/api/register", "/api/health"];

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  const isProtectedPage =
    pathname.startsWith("/channels") ||
    pathname.startsWith("/dm") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/onboarding");

  const isApiRoute = pathname.startsWith("/api/");
  const isPublicApi = PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (!isProtectedPage && (!isApiRoute || isPublicApi)) {
    return NextResponse.next();
  }

  const secret = process.env.NEXTAUTH_SECRET;
  const sessionToken = secret ? await getToken({ req, secret }) : null;
  const authHeader = req.headers.get("authorization");
  const hasBearer = Boolean(authHeader && authHeader.startsWith("Bearer ") && authHeader.length > 12);

  if (isApiRoute) {
    if (!sessionToken && !hasBearer) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (isProtectedPage && !sessionToken) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith("/admin") && sessionToken?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/channels", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/channels/:path*",
    "/dm/:path*",
    "/admin/:path*",
    "/onboarding/:path*",
    "/api/:path*",
  ],
};
