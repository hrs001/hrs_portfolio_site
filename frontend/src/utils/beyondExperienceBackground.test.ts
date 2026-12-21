import { describe, expect, it } from "vitest";
import { resolveBeyondExperienceBackground } from "@/utils/beyondExperienceBackground";

describe("resolveBeyondExperienceBackground", () => {
  it("returns trimmed CMS url and alt", () => {
    expect(
      resolveBeyondExperienceBackground({
        image_url: " /images/beyond.jpg ",
        image_alt: "Backdrop",
      }),
    ).toEqual({ url: "/images/beyond.jpg", alt: "Backdrop" });
  });

  it("handles missing optional background", () => {
    expect(resolveBeyondExperienceBackground(null)).toEqual({ url: null, alt: "" });
    expect(resolveBeyondExperienceBackground(undefined)).toEqual({ url: null, alt: "" });
    expect(
      resolveBeyondExperienceBackground({ image_url: "  ", image_alt: "" }),
    ).toEqual({ url: null, alt: "" });
  });
});