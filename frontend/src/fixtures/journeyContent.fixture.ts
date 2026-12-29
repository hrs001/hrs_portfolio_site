import type { JourneyContent } from "@/types/journey";

/** Placeholder journey copy — replace via API integration. */

export const journeyContentFixture: JourneyContent = {
  professionalIntro: {
    title: "Professional Journey",
    introduction:
      "{{ Editorial introduction to professional experience — roles, impact, and trajectory. }}",
  },
  academicIntro: {
    title: "Academic Journey",
    introduction:
      "{{ Editorial introduction to academic background — qualifications, coursework, and performance. }}",
  },
  technicalIntro: {
    title: "Technical Expertise",
    introduction:
      "{{ Brief introduction to tools and technologies — order preserved from content source. }}",
  },
  experience: [
    {
      id: "exp-01",
      organization: "{{ Organisation Name }}",
      role: "{{ Role Title }}",
      startDate: "2025-01-01",
      endDate: null,
      isPresent: true,
      companyIntroduction: null,
      projects: [
        {
          projectId: "proj-fixture-01",
          responsibilities: [
            "{{ Responsibility one — placeholder bullet. }}",
            "{{ Responsibility two — placeholder bullet. }}",
          ],
          achievements: [
            {
              id: "ach-01",
              highlight: "{{ 42% }}",
              text: "{{ Achievement with measurable outcome placeholder. }}",
            },
            {
              id: "ach-02",
              text: "{{ Descriptive achievement without a numeric metric. }}",
            },
          ],
        },
        {
          projectId: "proj-fixture-03",
          responsibilities: ["{{ Project gamma — contribution placeholder. }}"],
          achievements: [],
        },
      ],
      responsibilities: [],
      achievements: [],
      associatedProjectIds: ["proj-fixture-01", "proj-fixture-03"],
    },
    {
      id: "exp-02",
      organization: "{{ Previous Organisation }}",
      role: "{{ Previous Role }}",
      startDate: "2023-06-01",
      endDate: "2024-12-01",
      responsibilities: ["{{ Earlier responsibility placeholder. }}"],
      achievements: [
        {
          id: "ach-03",
          text: "{{ Earlier impact statement placeholder. }}",
        },
      ],
      associatedProjectIds: ["proj-fixture-02"],
    },
  ],
  education: [
    {
      id: "edu-01",
      institution: "{{ Institution Name }}",
      degree: "{{ Degree / Qualification }}",
      startDate: "2023-01-01",
      endDate: "2027-01-01",
      cgpa: "{{ CGPA / 10 }}",
      coursework: ["{{ Course A }}", "{{ Course B }}", "{{ Course C }}"],
      additionalDetails: "{{ Optional honours, thesis, or academic note. }}",
    },
    {
      id: "edu-02",
      institution: "{{ Earlier Institution }}",
      degree: "{{ Earlier Qualification }}",
      startDate: "2020-01-01",
      endDate: "2022-01-01",
      cgpa: null,
      coursework: ["{{ Course placeholder }}"],
      additionalDetails: null,
    },
  ],
  skillCategories: [
    { id: "cat-programming", title: "Programming & SQL", sortOrder: 1 },
    { id: "cat-ml-ai", title: "Machine Learning & AI", sortOrder: 2 },
    { id: "cat-libraries", title: "Libraries & Frameworks", sortOrder: 3 },
    { id: "cat-data", title: "Data, BI & Storage", sortOrder: 4 },
    { id: "cat-platform", title: "Cloud & DevOps", sortOrder: 5 },
  ],
  skills: [
    { id: "skill-1", name: "TypeScript", categoryId: "cat-programming", sortOrder: 1 },
    { id: "skill-2", name: "Python", categoryId: "cat-programming", sortOrder: 2 },
    { id: "skill-3", name: "Machine Learning", categoryId: "cat-ml-ai", sortOrder: 3 },
    { id: "skill-4", name: "FastAPI", categoryId: "cat-libraries", sortOrder: 4 },
    { id: "skill-5", name: "{{ Skill placeholder }}", categoryId: "cat-libraries", sortOrder: 5 },
    { id: "skill-6", name: "PostgreSQL", categoryId: "cat-data", sortOrder: 6 },
    { id: "skill-7", name: "Docker", categoryId: "cat-platform", sortOrder: 7 },
  ],
};