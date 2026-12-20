import type { ProfileConnectionsContent } from "@/types/profile";

/** Mirrors backend/data/profile_snapshot.json — preview fallback when profile API fails. */

export const profileConnectionsFixture: ProfileConnectionsContent = {
  resume: {
    label: "Download Resume",
    fileUrl: "/files/resume-placeholder.pdf",
  },
  socialLinks: [
    {
      id: "social-linkedin",
      platform: "linkedin",
      label: "LinkedIn",
      url: "https://www.linkedin.com/in/example",
      icon: null,
      sort_order: 1,
    },
    {
      id: "social-github",
      platform: "github",
      label: "GitHub",
      url: "https://github.com/example",
      icon: null,
      sort_order: 2,
    },
  ],
  contactCta: {
    label: "Get in Touch",
    href: "#contact",
  },
  availability: {
    status: "{{ availability status — replace via Google Sheets }}",
    detail: "{{ optional availability detail }}",
  },
};