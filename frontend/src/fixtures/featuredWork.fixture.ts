import type { FeaturedWorkContent } from "@/types/work";

/** Placeholder Featured Work copy — replace via API integration. */

export const featuredWorkContentFixture: FeaturedWorkContent = {
  intro: {
    title: "Featured Work & Impact",
    introduction:
      "{{ Editorial introduction to selected projects, competition results, leadership roles, and credentials. }}",
  },
  achievements: [
    {
      id: "ach-f-01",
      competitionName: "{{ Competition Name }}",
      rank: "{{ First Place }}",
      description:
        "{{ Short description of the solution developed, the work completed, and the outcome achieved. }}",
      sortOrder: 1,
    },
    {
      id: "ach-f-02",
      competitionName: "{{ Another Competition }}",
      rank: "{{ Rank / Result }}",
      description: null,
      sortOrder: 2,
    },
  ],
  positions: [
    {
      id: "por-01",
      roleTitle: "{{ Position / Role }}",
      organization: "{{ Organisation }}",
      startDate: "2024-01-01",
      endDate: null,
      isPresent: true,
      responsibilities: [
        "{{ Responsibility or contribution placeholder. }}",
        "{{ Another contribution placeholder. }}",
      ],
      outcomes: "{{ Optional notable outcome or impact. }}",
      sortOrder: 1,
    },
    {
      id: "por-02",
      roleTitle: "{{ Previous Role }}",
      organization: "{{ Previous Organisation }}",
      startDate: "2022-06-01",
      endDate: "2023-12-01",
      responsibilities: ["{{ Earlier responsibility placeholder. }}"],
      outcomes: null,
      sortOrder: 2,
    },
  ],
  certifications: [
    {
      id: "cert-01",
      name: "{{ Certification Name }}",
      issuer: "{{ Issuing Organisation }}",
      issueDate: "2025-01-01",
      expiryDate: null,
      verificationUrl: null,
      sortOrder: 1,
    },
    {
      id: "cert-02",
      name: "{{ Another Certification }}",
      issuer: "{{ Issuer }}",
      issueDate: "2024-06-01",
      expiryDate: "2027-06-01",
      verificationUrl: "https://example.com/verify-placeholder",
      sortOrder: 2,
    },
  ],
};