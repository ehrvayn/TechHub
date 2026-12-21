import { describe, it, expect } from "vitest";
import { NAME_MAX_LENGTH, cleanName, validateName } from "./names";

describe("cleanName", () => {
  it("trims text and turns blank values into null", () => {
    expect(cleanName("  Ana  ")).toBe("Ana");
    expect(cleanName("   ")).toBeNull();
    expect(cleanName(undefined)).toBeNull();
  });
});

describe("validateName", () => {
  it("reports a missing name for the step label", () => {
    expect(validateName("", "First name")).toBe("Enter your first name.");
    expect(validateName("   ", "Last name")).toBe("Enter your last name.");
  });

  it("rejects names longer than the limit", () => {
    expect(validateName("a".repeat(NAME_MAX_LENGTH + 1), "First name")).toBe(
      `First name must be ${NAME_MAX_LENGTH} characters or fewer.`,
    );
  });

  it("rejects control characters", () => {
    expect(validateName("Ana\nCruz", "First name")).toBe(
      "First name contains characters that can't be saved.",
    );
  });

  it("accepts names with spaces, hyphens, and apostrophes", () => {
    expect(validateName(" Mary Jane ", "First name")).toBeNull();
    expect(validateName("O'Connor-Smith", "Last name")).toBeNull();
  });
});
