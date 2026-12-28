import type {
  FeaturedWorkContentApi,
  HeroContentApi,
  JourneyContentApi,
  ProfileOverviewContentApi,
} from "@/types/cmsApi";
import type { HeroContent, HeroImageConfig } from "@/types/hero";
import type { JourneyContent } from "@/types/journey";
import type { ProfileOverviewData } from "@/types/profile";
import type { FeaturedWorkContent } from "@/types/work";

export function mapHeroFromApi(api: HeroContentApi): {
  content: HeroContent;
  image: HeroImageConfig;
} {
  return {
    content: {
      name: api.name,
      tagline: api.tagline,
      introduction: api.introduction,
      exploreCtaLabel: api.explore_cta_label,
      contactCtaLabel: api.contact_cta_label,
    },
    image: {
      src: api.background_image.url,
      alt: api.background_image.alt || "Hero photograph",
    },
  };
}

export function mapProfileOverviewFromApi(api: ProfileOverviewContentApi): ProfileOverviewData {
  return {
    identity: {
      name: api.identity.name,
      tagline: api.identity.tagline,
      location: api.identity.location,
      specialisations: api.identity.specialisations,
    },
    introduction: {
      headline: api.introduction.headline,
      introduction: api.introduction.introduction,
      professionalSummary: api.introduction.professional_summary,
      aboutMe: api.introduction.about_me,
    },
    activity: {
      currentlyWorkingOn: api.activity.currently_working_on.map((item) => ({
        id: item.id,
        title: item.title,
        detail: item.detail ?? undefined,
      })),
      ongoingProjects: api.activity.ongoing_projects.map((item) => ({
        id: item.id,
        title: item.title,
        detail: item.detail ?? undefined,
      })),
      upcomingProjects: api.activity.upcoming_projects.map((item) => ({
        id: item.id,
        title: item.title,
        detail: item.detail ?? undefined,
      })),
    },
    image: {
      src: api.image.src,
      alt: api.image.alt || "Profile photograph",
      objectPosition: api.image.object_position ?? "50% 15%",
    },
    logo: {
      src: api.logo.src,
      alt: api.logo.alt || "Personal logo",
    },
  };
}

function capitalizeSentenceStart(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function mapFeaturedWorkFromApi(api: FeaturedWorkContentApi): FeaturedWorkContent {
  return {
    intro: {
      title: api.intro.title,
      introduction: api.intro.introduction,
    },
    achievements: api.achievements.map((row) => ({
      id: row.id,
      competitionName: row.competition_name,
      rank: row.rank,
      description: row.description,
      sortOrder: row.sort_order,
    })),
    positions: api.positions.map((row) => ({
      id: row.id,
      roleTitle: row.role_title,
      organization: row.organization,
      startDate: row.start_date,
      endDate: row.end_date,
      isPresent: row.is_present,
      responsibilities: row.responsibilities.map(capitalizeSentenceStart).filter(Boolean),
      outcomes: row.outcomes ? capitalizeSentenceStart(row.outcomes) : null,
      sortOrder: row.sort_order,
    })),
    certifications: api.certifications.map((row) => ({
      id: row.id,
      name: row.name,
      issuer: row.issuer,
      issueDate: row.issue_date,
      expiryDate: row.expiry_date,
      verificationUrl: row.verification_url,
      sortOrder: row.sort_order,
    })),
  };
}

export function mapJourneyFromApi(api: JourneyContentApi): JourneyContent {
  return {
    professionalIntro: {
      title: api.professional_intro.title,
      introduction: api.professional_intro.introduction,
    },
    academicIntro: {
      title: api.academic_intro.title,
      introduction: api.academic_intro.introduction,
    },
    technicalIntro: {
      title: api.technical_intro.title,
      introduction: api.technical_intro.introduction,
    },
    experience: api.experience.map((row) => ({
      id: row.id,
      organization: row.organization,
      role: row.role,
      startDate: row.start_date,
      endDate: row.end_date,
      isPresent: row.is_present,
      companyIntroduction: row.company_introduction,
      projects: row.projects.map((project) => ({
        projectId: project.project_id,
        responsibilities: project.responsibilities.map(capitalizeSentenceStart).filter(Boolean),
        achievements: project.achievements.map((a) => ({
          id: a.id,
          text: capitalizeSentenceStart(a.text),
          highlight: a.highlight ?? undefined,
        })),
      })),
      responsibilities: row.responsibilities.map(capitalizeSentenceStart).filter(Boolean),
      achievements: row.achievements.map((a) => ({
        id: a.id,
        text: capitalizeSentenceStart(a.text),
        highlight: a.highlight ?? undefined,
      })),
      associatedProjectIds: row.associated_project_ids,
    })),
    education: api.education.map((row) => ({
      id: row.id,
      institution: row.institution,
      degree: row.degree,
      startDate: row.start_date,
      endDate: row.end_date,
      isPresent: row.is_present,
      cgpa: row.cgpa,
      coursework: row.coursework,
      additionalDetails: row.additional_details,
    })),
    skills: api.skills.map((row) => ({
      id: row.id,
      name: row.name,
      sortOrder: row.sort_order,
    })),
  };
}