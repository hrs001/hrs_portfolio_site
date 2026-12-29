import { describe, expect, it } from "vitest";
import {
  mapFeaturedWorkFromApi,
  mapHeroFromApi,
  mapProfileOverviewFromApi,
} from "@/utils/cmsMappers";

describe("cmsMappers", () => {
  it("maps hero snake_case API fields to presentation model", () => {
    const mapped = mapHeroFromApi({
      name: "Ada",
      tagline: "Engineer",
      introduction: "Intro",
      explore_cta_label: "Explore",
      contact_cta_label: "Contact",
      background_image: {
        url: "/images/hero.jpg",
        alt: "Hero alt",
        object_position: "50% 10%",
      },
    });

    expect(mapped.content.exploreCtaLabel).toBe("Explore");
    expect(mapped.image.src).toBe("/images/hero.jpg");
  });

  it("maps profile overview activity lists", () => {
    const mapped = mapProfileOverviewFromApi({
      identity: {
        name: "Ada",
        tagline: "T",
        location: "London",
        specialisations: ["ML"],
      },
      introduction: {
        headline: "H",
        introduction: "I",
        profile_content: "Unified story",
      },
      activity: {
        currently_working_on: [{ id: "1", title: "Task", detail: null }],
        upcoming_projects: [],
      },
      image: { src: null, alt: "", object_position: null },
      logo: { src: null, alt: "" },
    });

    expect(mapped.identity.location).toBe("London");
    expect(mapped.identity.specialisations).toEqual(["ML"]);
    expect(mapped.activity.currentlyWorkingOn).toHaveLength(1);
    expect(mapped.introduction.profileContent).toBe("Unified story");
  });

  it("maps featured work API rows", () => {
    const mapped = mapFeaturedWorkFromApi({
      intro: { title: "Work", introduction: "Intro" },
      achievements: [
        {
          id: "a1",
          competition_name: "Hack",
          rank: "1",
          description: null,
          sort_order: 1,
        },
      ],
      positions: [],
      certifications: [],
    });

    expect(mapped.achievements[0]?.competitionName).toBe("Hack");
  });
});