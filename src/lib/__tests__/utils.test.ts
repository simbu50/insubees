import { describe, it, expect } from "vitest";
import { cn, formatINR, formatCompact, daysUntil } from "../utils";

describe("cn", () => {
  it("merges tailwind classes, later wins", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });
});

describe("formatINR", () => {
  it("formats paise as rupees", () => {
    expect(formatINR(49900)).toContain("499");
  });
});

describe("formatCompact", () => {
  it("compacts large numbers", () => {
    expect(formatCompact(1500)).toMatch(/1.5K/i);
  });
});

describe("daysUntil", () => {
  it("returns a positive number for future dates", () => {
    const future = new Date(Date.now() + 5 * 86400000);
    expect(daysUntil(future)).toBeGreaterThan(3);
  });
});
