import { describe, it, expect } from "vitest";
import {
  hasCompletedProfile,
  requiresOnboarding,
  sanitizeReturnTo,
} from "./onboarding";

describe("requiresOnboarding", () => {
  it("requires email/password users to complete a missing profile", () => {
    expect(
      requiresOnboarding("auth0|123", { first_name: null, last_name: null }),
    ).toBe(true);
    expect(
      requiresOnboarding("auth0|123", { first_name: "Ana", last_name: "  " }),
    ).toBe(true);
  });

  it("skips users who already have both names", () => {
    expect(
      requiresOnboarding("auth0|123", { first_name: "Ana", last_name: "Cruz" }),
    ).toBe(false);
  });

  it("does not force social provider users through onboarding", () => {
    expect(
      requiresOnboarding("google-oauth2|123", {
        first_name: null,
        last_name: null,
      }),
    ).toBe(false);
    expect(
      requiresOnboarding("github|123", { first_name: "Ana", last_name: null }),
    ).toBe(false);
  });

  it("ignores users that were not synced yet", () => {
    expect(requiresOnboarding("auth0|123", undefined)).toBe(false);
  });
});

describe("hasCompletedProfile", () => {
  it("requires both names to contain text", () => {
    expect(hasCompletedProfile({ first_name: "Ana", last_name: "Cruz" })).toBe(
      true,
    );
    expect(hasCompletedProfile({ first_name: "Ana", last_name: "" })).toBe(
      false,
    );
    expect(hasCompletedProfile(null)).toBe(false);
  });
});

describe("sanitizeReturnTo", () => {
  it("keeps same-site paths with their query string", () => {
    expect(sanitizeReturnTo("/orders/12?tab=items")).toBe("/orders/12?tab=items");
    expect(sanitizeReturnTo("/cart")).toBe("/cart");
  });

  it("rejects external and protocol-relative destinations", () => {
    expect(sanitizeReturnTo("https://evil.example")).toBe("/");
    expect(sanitizeReturnTo("//evil.example")).toBe("/");
    expect(sanitizeReturnTo("/\\evil.example")).toBe("/");
  });

  it("does not send users back to onboarding or auth routes", () => {
    expect(sanitizeReturnTo("/onboarding")).toBe("/");
    expect(sanitizeReturnTo("/onboarding/step-2")).toBe("/");
    expect(sanitizeReturnTo("/auth/logout")).toBe("/");
  });

  it("uses the provided fallback for invalid values", () => {
    expect(sanitizeReturnTo(undefined, "/admin")).toBe("/admin");
    expect(sanitizeReturnTo(["/cart"], "/admin")).toBe("/admin");
  });
});
