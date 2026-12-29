import { Camera, Compass, Gamepad2, Lightbulb, Plane } from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BeyondDock } from "@/sections/portfolio/beyond/BeyondDock";
import { PhilosophySection } from "@/sections/portfolio/beyond/PhilosophySection";
import type { InspirationItem, InterestItem, PhilosophyItem } from "@/types/beyond";
import {
  bookAccessibleName,
  safeExternalUrl,
  selectBeyondQuote,
} from "@/utils/beyondDock";
import { resolveInterestIcon } from "@/utils/interestIcons";

const philosophy = (over: Partial<PhilosophyItem>): PhilosophyItem => ({
  id: "p",
  variant: "quote",
  body: "Quote body",
  emphasis: [],
  sort_order: 1,
  ...over,
});

const interest: InterestItem = {
  interest_id: "i1",
  title: "Test hobby",
  description: "Hidden interest description",
  image_url: "https://example.com/i.jpg",
  icon: "📷",
  layout_variant: "default",
  sort_order: 1,
};

const book = (over: Partial<InspirationItem>): InspirationItem => ({
  id: "b1",
  title: "Test title",
  category: "book",
  attribution: "Test author",
  cover_image_url: "https://example.com/c.jpg",
  display_cover_url: null,
  description: "Hidden book description",
  reflection: "Hidden reflection",
  url: "https://example.com/one",
  sort_order: 1,
  ...over,
});

describe("beyond dock helpers", () => {
  it("selects the first quote only", () => {
    const items = [
      philosophy({ id: "late", sort_order: 5 }),
      philosophy({ id: "principle", variant: "principle", sort_order: 0 }),
      philosophy({ id: "early", sort_order: 2 }),
    ];
    expect(selectBeyondQuote(items)?.id).toBe("early");
    expect(selectBeyondQuote([philosophy({ variant: "principle" })])).toBeNull();
  });

  it("names books by title and author", () => {
    expect(bookAccessibleName("T", null)).toBe("T");
    expect(bookAccessibleName("T", "Author")).toBe("T by Author");
  });

  it("allows only http(s) URLs", () => {
    expect(safeExternalUrl(" https://example.com/a ")).toBe("https://example.com/a");
    for (const bad of [null, "", "javascript:alert(1)", "data:text/html,x", "/relative", "https://"]) {
      expect(safeExternalUrl(bad)).toBeNull();
    }
  });
});

describe("resolveInterestIcon", () => {
  it("resolves names, aliases, emoji, and fallbacks", () => {
    expect(resolveInterestIcon("lightbulb", "Anything")).toBe(Lightbulb);
    expect(resolveInterestIcon("Gamepad2", "Anything")).toBe(Gamepad2);
    expect(resolveInterestIcon("✈️", "Anything")).toBe(Plane);
    expect(resolveInterestIcon("🦄", "Photography")).toBe(Camera);
    expect(resolveInterestIcon("", "Unknown")).toBe(Compass);
    expect(resolveInterestIcon("constructor", "Unknown")).toBe(Compass);
  });
});

describe("beyond dock rendering", () => {
  it("renders one quote and ignores principle entries", () => {
    const html = renderToStaticMarkup(
      createElement(PhilosophySection, {
        items: [
          philosophy({}),
          philosophy({
            id: "p1",
            variant: "principle",
            body: "First principle body",
            sort_order: 2,
          }),
          philosophy({
            id: "p2",
            variant: "principle",
            body: "Second principle body",
            sort_order: 3,
          }),
        ],
      }),
    );
    expect(html).toContain("Quote body");
    expect(html).not.toContain("Personal Philosophy");
    expect(html).not.toContain("First principle body");
    expect(html).not.toContain("Second principle body");
    expect(html).not.toContain("Build to Understand");
    expect(html).not.toContain("Think Beyond the Obvious");
  });

  it("renders interests and identical books with visible titles and safe links", () => {
    const html = renderToStaticMarkup(
      createElement(BeyondDock, {
        interests: [interest],
        inspiration: [
          book({ id: "b2", title: "Second title", url: "https://example.com/two", sort_order: 2 }),
          book({}),
          book({ id: "b3", url: "javascript:alert(1)", sort_order: 3 }),
        ],
      }),
    );
    expect(html).toContain("Test hobby");
    expect(html).toContain("Interests");
    expect(html).toContain("Reading &amp;");
    expect(html).toContain("Inspiration");
    expect(html).toContain('aria-label="Reading &amp; Inspiration"');
    expect(html).toContain("Test title");
    expect(html).toContain("Second title");
    expect(html).toContain("Test title by Test author");
    expect(html).not.toMatch(/bookAuthor|Hidden|<img|title=|javascript|📷|>01<|>02<|>03</);
    expect([...html.matchAll(/href="([^"]+)" target="_blank" rel="noopener noreferrer"/g)].map((m) => m[1])).toEqual([
      "https://example.com/one",
      "https://example.com/two",
    ]);
    const artwork = [...html.matchAll(/<svg[^>]*>(.*?)<\/svg>/g)].map((m) => m[1]);
    const books = artwork.filter((markup) => markup.includes("bookCover") || markup.length > 0);
    expect(html.match(/<svg/g)?.length).toBeGreaterThanOrEqual(4);
    expect(new Set(artwork.slice(-3)).size).toBe(1);
    expect(books.length).toBeGreaterThan(0);
  });

  it("renders every CMS book without a fixed collection size", () => {
    const html = renderToStaticMarkup(
      createElement(BeyondDock, {
        interests: [interest],
        inspiration: Array.from({ length: 12 }, (_, index) =>
          book({
            id: `b${index + 1}`,
            title: `Title ${index + 1}`,
            url: `https://example.com/${index + 1}`,
            sort_order: index + 1,
          }),
        ),
      }),
    );
    expect([...html.matchAll(/href="https:\/\/example.com\/\d+"/g)]).toHaveLength(12);
    expect(html).toContain("Title 12");
  });

  it("renders nothing without items", () => {
    expect(renderToStaticMarkup(createElement(BeyondDock, { interests: [], inspiration: [] }))).toBe("");
  });
});
