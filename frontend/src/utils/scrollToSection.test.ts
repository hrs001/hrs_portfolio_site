import { describe, expect, it } from "vitest";
import { hashToSectionId, parseCssPx, portfolioSectionHref } from "@/utils/scrollToSection";

describe("scrollToSection helpers", () => {
  it("parses CSS pixel values and falls back when invalid", () => {
    expect(parseCssPx("64px", 0)).toBe(64);
    expect(parseCssPx("8", 0)).toBe(8);
    expect(parseCssPx("", 12)).toBe(12);
    expect(parseCssPx("auto", 12)).toBe(12);
  });

  it("normalises hash fragments into section ids", () => {
    expect(hashToSectionId("#contact")).toBe("contact");
    expect(hashToSectionId("work")).toBe("work");
    expect(hashToSectionId("#")).toBe("");
  });

  it("builds homepage section hrefs", () => {
    expect(portfolioSectionHref("journey")).toBe("/#journey");
  });
});
