// Invented address-shaped inputs only. "0000" and "00000" are intentionally
// non-deliverable fixture placeholders, not real property or postal identifiers.
import { describe, expect, it } from "vitest";
import { leadProjectName } from "./leadProjectName";

describe("leadProjectName", () => {
  const street = "0000 N Fictional Fixture Way";
  const otherStreet = "0000 Imaginary Fixture St";
  it.each([
    [street + ", Chicago, Illinois 00000", street],
    [street + ", Chicago, IL, 00000-0000, USA", street],
    [street + " Chicago Illinois 00000", street],
    [street + " Chicago, IL 00000", street],
    [otherStreet + ", Fictional City, XX 00000", otherStreet],
    [street + "\nChicago, Illinois 00000", street],
    [street + " 00000", street],
    [street, street],
    ["0000 W Fictional Fixture Ave", "0000 W Fictional Fixture Ave"],
    ["Synthetic Workshop, Fictional City", "Synthetic Workshop, Fictional City"],
    ["Fixture 00000", "Fixture 00000"],
  ])("preserves or extracts the expected synthetic fixture name", (name, expected) => {
    expect(leadProjectName(name)).toBe(expected);
  });
});
