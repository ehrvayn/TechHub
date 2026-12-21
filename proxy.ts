import { NextResponse, type NextRequest } from "next/server";
import { auth0 } from "./lib/auth/auth0";
import { ONBOARDING_PATH, sanitizeReturnTo } from "./lib/onboarding";
import { getOnboardingStatus } from "./lib/services/userService";

const ASSET_EXTENSION = /\.[^/]+$/;

function isPageNavigation(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (request.method !== "GET") return false;
  if (pathname.startsWith("/auth")) return false;
  if (pathname === "/api" || pathname.startsWith("/api/")) return false;
  if (
    pathname === ONBOARDING_PATH ||
    pathname.startsWith(`${ONBOARDING_PATH}/`)
  ) {
    return false;
  }
  if (ASSET_EXTENSION.test(pathname)) return false;

  const accept = request.headers.get("accept") ?? "";
  const acceptsHtml = accept.includes("text/html");
  const acceptsRsc = accept.includes("text/x-component");
  const isRscNavigation = request.headers.get("rsc") === "1";
  return acceptsHtml || acceptsRsc || isRscNavigation;
}

export async function proxy(request: NextRequest) {
  const authResponse = await auth0.middleware(request);

  if (!isPageNavigation(request)) {
    return authResponse;
  }

  try {
    const session = await auth0.getSession(request);
    if (!session) return authResponse;

    const needsOnboarding = await getOnboardingStatus(session.user.sub);
    if (!needsOnboarding) return authResponse;

    const returnUrl = request.nextUrl.clone();
    returnUrl.searchParams.delete("_rsc");

    const redirectUrl = new URL(ONBOARDING_PATH, request.url);
    const returnTo = sanitizeReturnTo(
      `${returnUrl.pathname}${returnUrl.search}`,
    );
    if (returnTo !== "/") {
      redirectUrl.searchParams.set("returnTo", returnTo);
    }

    const redirect = NextResponse.redirect(redirectUrl);
    authResponse.cookies.getAll().forEach((cookie) => {
      redirect.cookies.set(cookie);
    });
    return redirect;
  } catch (error) {
    console.log(error);
    return authResponse;
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
