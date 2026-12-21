import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/database/db", () => ({
  query: vi.fn(),
}));

import { query } from "@/lib/database/db";
import {
  completeOnboarding,
  getOnboardingStatus,
  resolveAuth0Names,
} from "./userService";

const mockQuery = vi.mocked(query);

beforeEach(() => {
  mockQuery.mockReset();
});

describe("resolveAuth0Names", () => {
  it("ignores the placeholder name claim on email/password users", () => {
    expect(
      resolveAuth0Names({
        sub: "auth0|123",
        email: "ana@example.com",
        name: "ana@example.com",
      }),
    ).toEqual({ firstName: null, lastName: null });
  });

  it("splits the full name claim for GitHub profiles", () => {
    expect(
      resolveAuth0Names({ sub: "github|123", name: "Ana Maria Cruz" }),
    ).toEqual({ firstName: "Ana", lastName: "Maria Cruz" });
  });

  it("keeps explicit given and family names", () => {
    expect(
      resolveAuth0Names({
        sub: "google-oauth2|123",
        given_name: "Ana",
        family_name: "Cruz",
        name: "Ignored Name",
      }),
    ).toEqual({ firstName: "Ana", lastName: "Cruz" });
  });

  it("keeps a single provider name as the first name", () => {
    expect(resolveAuth0Names({ sub: "github|123", name: "Ana" })).toEqual({
      firstName: "Ana",
      lastName: null,
    });
  });
});

describe("getOnboardingStatus", () => {
  it("returns true for an email/password user with missing names", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [{ first_name: null, last_name: null }],
    } as never);

    await expect(getOnboardingStatus("auth0|123")).resolves.toBe(true);
  });

  it("returns false for a completed profile or a social user", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [{ first_name: "Ana", last_name: "Cruz" }],
    } as never);
    await expect(getOnboardingStatus("auth0|123")).resolves.toBe(false);

    mockQuery.mockResolvedValueOnce({
      rows: [{ first_name: null, last_name: null }],
    } as never);
    await expect(getOnboardingStatus("google-oauth2|123")).resolves.toBe(
      false,
    );
  });
});

describe("completeOnboarding", () => {
  it("rejects social provider accounts", async () => {
    const result = await completeOnboarding(
      "google-oauth2|123",
      "Ana",
      "Cruz",
    );

    expect(result).toEqual({
      success: false,
      status: 403,
      message: "Onboarding is only for email and password accounts.",
    });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("validates both names before touching the database", async () => {
    const result = await completeOnboarding("auth0|123", "  ", "Cruz");

    expect(result).toEqual({
      success: false,
      status: 400,
      message: "Enter your first name.",
    });
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("saves trimmed names when the profile is incomplete", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [{ first_name: null, last_name: null }],
      } as never)
      .mockResolvedValueOnce({
        rows: [{ first_name: "Ana", last_name: "Cruz" }],
      } as never);

    const result = await completeOnboarding("auth0|123", " Ana ", " Cruz ");

    expect(result).toEqual({
      success: true,
      status: 200,
      message: "Profile saved.",
      user: { first_name: "Ana", last_name: "Cruz" },
    });
    expect(mockQuery).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("UPDATE users"),
      ["auth0|123", "Ana", "Cruz"],
    );
  });

  it("lets a partially named profile finish both names", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [{ first_name: "Old", last_name: null }],
      } as never)
      .mockResolvedValueOnce({
        rows: [{ first_name: "Anne", last_name: "Cruz" }],
      } as never);

    const result = await completeOnboarding("auth0|123", "Anne", "Cruz");

    expect(result).toEqual({
      success: true,
      status: 200,
      message: "Profile saved.",
      user: { first_name: "Anne", last_name: "Cruz" },
    });
    expect(mockQuery).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("SET first_name = $2"),
      ["auth0|123", "Anne", "Cruz"],
    );
  });

  it("refuses to overwrite a completed profile", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [{ first_name: "Ana", last_name: "Cruz" }],
    } as never);

    const result = await completeOnboarding("auth0|123", "Other", "Name");

    expect(result).toEqual({
      success: false,
      status: 409,
      message: "Your profile is already set up.",
    });
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("returns not found when the user row is missing", async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] } as never);

    const result = await completeOnboarding("auth0|missing", "Ana", "Cruz");

    expect(result).toEqual({
      success: false,
      status: 404,
      message: "We couldn't find your account. Please sign in again.",
    });
  });
});
