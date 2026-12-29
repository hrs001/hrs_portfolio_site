import type {
  ProfileActivityContent,
  ProfileIdentityContent,
  ProfileIntroductionContent,
} from "@/types/profile";

/** Placeholder copy — replace via API integration. Do not treat as final portfolio text. */

export const profileIdentityFixture: ProfileIdentityContent = {
  name: "Harsh Srivastava",
  tagline: "{{ personal tagline }}",
  location: "{{ location }}",
  specialisations: ["{{ specialisation A }}", "{{ specialisation B }}"],
};

export const profileIntroductionFixture: ProfileIntroductionContent = {
  headline: "{{ professional headline }}",
  introduction: "{{ short professional introduction }}",
  profileContent: "{{ unified profile content — replace via Google Sheets }}",
};

export const profileActivityFixture: ProfileActivityContent = {
  currentlyWorkingOn: [{ id: "c1", title: "{{ current focus }}", detail: "{{ detail }}" }],
  upcomingProjects: [{ id: "u1", title: "{{ upcoming project }}" }],
};