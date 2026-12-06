import { describe, expect, it } from "vitest";

import { cn } from "./cn.ts";

describe("cn", () => {
  it("drops falsy values and lets later Tailwind classes win", () => {
    const disabled = false;

    expect(cn("px-2 py-1", disabled && "hidden", "px-4")).toBe("py-1 px-4");
  });
});
