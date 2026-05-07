import { test, expect, describe } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  test("merges class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  test("handles a single class name", () => {
    expect(cn("foo")).toBe("foo");
  });

  test("filters out falsy values", () => {
    expect(cn("foo", undefined, null, false, "", "bar")).toBe("foo bar");
  });

  test("handles conditional object syntax", () => {
    expect(cn({ foo: true, bar: false, baz: true })).toBe("foo baz");
  });

  test("handles array syntax", () => {
    expect(cn(["foo", "bar"])).toBe("foo bar");
  });

  test("handles nested arrays", () => {
    expect(cn(["foo", ["bar", "baz"]])).toBe("foo bar baz");
  });

  test("resolves Tailwind conflicts by keeping the last class", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  test("resolves complex Tailwind conflicts", () => {
    expect(cn("text-sm text-lg")).toBe("text-lg");
  });

  test("handles mixed conditional and string inputs", () => {
    const isActive = true;
    const isDisabled = false;
    expect(cn("base", { active: isActive, disabled: isDisabled })).toBe(
      "base active"
    );
  });

  test("returns empty string when called with no arguments", () => {
    expect(cn()).toBe("");
  });

  test("handles all falsy inputs", () => {
    expect(cn(undefined, null, false)).toBe("");
  });

  test("does not duplicate identical class names (tailwind-merge deduplication)", () => {
    expect(cn("flex flex", "flex")).toBe("flex");
  });
});
