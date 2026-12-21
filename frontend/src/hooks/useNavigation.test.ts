import { describe, expect, it } from "vitest";
import { navigationHasSection } from "@/hooks/useNavigation";

describe("navigationHasSection", () => {
  it("returns false when navigation is undefined", () => {
    expect(navigationHasSection(undefined, "profile")).toBe(false);
  });

  it("respects CMS-published section ids only", () => {
    const navigation = {
      sections: [{ id: "work" }, { id: "contact" }],
    };
    expect(navigationHasSection(navigation, "work")).toBe(true);
    expect(navigationHasSection(navigation, "journey")).toBe(false);
  });
});