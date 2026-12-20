/** Featured Work & Impact — future source: GET /api/v1/projects, /achievements, work aggregate. */

export type FeaturedWorkIntroContent = {
  title: string;
  introduction: string;
};

export type Achievement = {
  id: string;
  competitionName: string;
  rank: string | null;
  description: string | null;
  sortOrder: number;
};

export type PositionOfResponsibility = {
  id: string;
  roleTitle: string;
  organization: string;
  startDate: string;
  endDate: string | null;
  isPresent?: boolean;
  responsibilities: string[];
  outcomes: string | null;
  sortOrder: number;
};

export type Certification = {
  id: string;
  name: string;
  issuer: string;
  issueDate: string | null;
  expiryDate: string | null;
  verificationUrl: string | null;
  sortOrder: number;
};

export type FeaturedWorkContent = {
  intro: FeaturedWorkIntroContent;
  achievements: Achievement[];
  positions: PositionOfResponsibility[];
  certifications: Certification[];
};