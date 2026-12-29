import { describe, expect, it } from "vitest";
import type { JourneyContentApi } from "@/types/cmsApi";
import { responsibilitiesForArchiveProject } from "@/utils/projectArchiveContributions";

const baseJourney = {
  professional_intro: { title: "", introduction: "" },
  academic_intro: { title: "", introduction: "" },
  technical_intro: { title: "", introduction: "" },
  experience: [],
  education: [],
  skills: [],
} satisfies JourneyContentApi;

describe("responsibilitiesForArchiveProject", () => {
  it("returns scoped responsibilities from experience projects", () => {
    const journey: JourneyContentApi = {
      ...baseJourney,
      experience: [
        {
          id: "e1",
          organization: "Co",
          role: "Intern",
          start_date: "2026-01",
          end_date: null,
          is_present: true,
          company_introduction: null,
          projects: [
            {
              project_id: "p1",
              responsibilities: [" Built pipeline ", ""],
              achievements: [],
            },
          ],
          responsibilities: [],
          achievements: [],
          associated_project_ids: [],
          sort_order: 0,
        },
      ],
    };

    expect(responsibilitiesForArchiveProject(journey, "p1")).toEqual(["Built pipeline"]);
    expect(responsibilitiesForArchiveProject(journey, "other")).toEqual([]);
  });

  it("falls back to legacy associated project responsibilities", () => {
    const journey: JourneyContentApi = {
      ...baseJourney,
      experience: [
        {
          id: "e1",
          organization: "Co",
          role: "Intern",
          start_date: "2026-01",
          end_date: null,
          is_present: true,
          company_introduction: null,
          projects: [],
          responsibilities: ["Legacy contribution"],
          achievements: [],
          associated_project_ids: ["p-legacy"],
          sort_order: 0,
        },
      ],
    };

    expect(responsibilitiesForArchiveProject(journey, "p-legacy")).toEqual([
      "Legacy contribution",
    ]);
  });
});