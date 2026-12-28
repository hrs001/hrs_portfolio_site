import { describe, expect, it } from "vitest";
import { resolveDirectContactMethods } from "@/utils/beyondContactMethods";

describe("resolveDirectContactMethods", () => {
  it("prefers CMS contact.methods over legacy email", () => {
    const methods = resolveDirectContactMethods({
      email: "legacy@example.com",
      methods: [
        {
          id: "wa-1",
          kind: "whatsapp",
          label: "WhatsApp",
          value: "+441234567890",
          sort_order: 1,
        },
      ],
    });
    expect(methods).toHaveLength(1);
    expect(methods[0]?.href).toBe("https://wa.me/441234567890");
  });

  it("falls back to contact.email only when methods are empty", () => {
    const methods = resolveDirectContactMethods({
      email: "ada@example.com",
      methods: [],
    });
    expect(methods).toHaveLength(1);
    expect(methods[0]?.href).toBe("mailto:ada@example.com");
  });

  it("returns empty list when CMS provides no contact channels", () => {
    expect(resolveDirectContactMethods({ email: null, methods: [] })).toEqual([]);
  });

  it("normalizes Whatsapp casing to WhatsApp", () => {
    const methods = resolveDirectContactMethods({
      email: null,
      methods: [
        {
          id: "wa-2",
          kind: "whatsapp",
          label: "Whatsapp",
          value: "+917905438840",
          sort_order: 1,
        },
      ],
    });
    expect(methods[0]?.label).toBe("WhatsApp");
  });
});