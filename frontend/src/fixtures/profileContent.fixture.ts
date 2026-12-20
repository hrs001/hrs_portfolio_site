import type {
  ProfileActivityContent,
  ProfileAvailabilityContent,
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
  professionalSummary: "{{ professional summary paragraph }}",
  aboutMe: "{{ detailed about me — longer form placeholder for API content. }}",
};

/** When null, Contact hides availability (configure via future profile API). */
export const profileAvailabilityFixture: ProfileAvailabilityContent | null = null;

export const profileActivityFixture: ProfileActivityContent = {
  currentlyWorkingOn: [{ id: "c1", title: "{{ current focus }}", detail: "{{ detail }}" }],
  ongoingProjects: [{ id: "o1", title: "{{ ongoing project }}" }],
  upcomingProjects: [{ id: "u1", title: "{{ upcoming project }}" }],
};