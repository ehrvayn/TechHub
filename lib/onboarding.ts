import { cleanName } from "@/lib/names";

export const ONBOARDING_PATH = "/onboarding";

export type ProfileNames = {
  first_name?: string | null;
  last_name?: string | null;
};

export function isDatabaseConnectionUser(sub: string): boolean {
  return sub.startsWith("auth0|");
}

export function hasCompletedProfile(
  user: ProfileNames | null | undefined,
): boolean {
  return Boolean(cleanName(user?.first_name) && cleanName(user?.last_name));
}

export function requiresOnboarding(
  sub: string,
  user: ProfileNames | null | undefined,
): boolean {
  if (!user || !isDatabaseConnectionUser(sub)) return false;
  return !hasCompletedProfile(user);
}

export function sanitizeReturnTo(value: unknown, fallback = "/"): string {
  if (typeof value !== "string") return fallback;

  const candidate = value.trim();
  if (!candidate.startsWith("/") || candidate.startsWith("//")) {
    return fallback;
  }

  try {
    const origin = "http://techhub.local";
    const url = new URL(candidate, origin);

    if (url.origin !== origin) return fallback;

    const isOnboardingRoute =
      url.pathname === ONBOARDING_PATH ||
      url.pathname.startsWith(`${ONBOARDING_PATH}/`);
    if (isOnboardingRoute || url.pathname.startsWith("/auth")) {
      return fallback;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
