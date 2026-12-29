/** Journey section content — future source: GET /api/v1/journey (Google Sheets). */

export type JourneyAchievement = {
  id: string;
  /** Primary statement or outcome copy */
  text: string;
  /** Optional metric or value to emphasise visually */
  highlight?: string;
};

/** Project-level contributions nested under a company timeline entry. */
export type ExperienceProjectContribution = {
  projectId: string;
  responsibilities: string[];
  achievements?: JourneyAchievement[];
};

export type ProfessionalExperience = {
  id: string;
  organization: string;
  role: string;
  /** ISO date YYYY-MM-DD */
  startDate: string;
  /** ISO date or null when current */
  endDate: string | null;
  isPresent?: boolean;
  /** Optional company-level context shown once above projects */
  companyIntroduction?: string | null;
  /**
   * When set, responsibilities and achievements are scoped per project.
   * `associatedProjectIds` should list the same ids for link resolution.
   */
  projects?: ExperienceProjectContribution[];
  /** Legacy company-level bullets when `projects` is omitted */
  responsibilities: string[];
  achievements: JourneyAchievement[];
  associatedProjectIds: string[];
};

export type AcademicEntry = {
  id: string;
  institution: string;
  degree: string;
  startDate: string;
  endDate: string | null;
  isPresent?: boolean;
  /** e.g. "8.4 / 10" — omitted when unknown */
  cgpa?: string | null;
  coursework: string[];
  additionalDetails?: string | null;
};

export type SkillCategory = {
  id: string;
  title: string;
  sortOrder: number;
};

export type TechnicalSkill = {
  id: string;
  name: string;
  categoryId: string;
  sortOrder: number;
};

export type JourneySectionIntroContent = {
  title: string;
  introduction: string;
};

export type JourneyContent = {
  professionalIntro: JourneySectionIntroContent;
  academicIntro: JourneySectionIntroContent;
  technicalIntro: JourneySectionIntroContent;
  experience: ProfessionalExperience[];
  education: AcademicEntry[];
  skillCategories: SkillCategory[];
  skills: TechnicalSkill[];
};