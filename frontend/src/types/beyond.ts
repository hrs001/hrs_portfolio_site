/** Beyond Professional Work — GET /api/v1/beyond */

export type PhilosophyVariant = "quote" | "principle";

export type PhilosophyItem = {
  id: string;
  variant: PhilosophyVariant;
  title: string | null;
  body: string;
  emphasis: string[];
  image_url: string | null;
  image_alt?: string | null;
  icon: string | null;
  sort_order: number;
};

export type InterestLayoutVariant = "default" | "wide" | "tall" | "feature";

export type InterestItem = {
  interest_id: string;
  title: string;
  description: string;
  image_url: string | null;
  image_alt?: string | null;
  icon: string;
  layout_variant: InterestLayoutVariant;
  sort_order: number;
};

export type InspirationItem = {
  id: string;
  title: string;
  category: string;
  attribution: string | null;
  cover_image_url: string | null;
  cover_image_alt?: string | null;
  display_cover_url: string | null;
  description: string | null;
  reflection: string | null;
  url: string | null;
  sort_order: number;
};

export type SocialLinkItem = {
  id: string;
  platform: string;
  label: string;
  url: string;
  icon?: string | null;
  sort_order: number;
};

export type PersonalResourceItem = {
  id: string;
  title: string;
  description: string | null;
  url: string;
  category?: string | null;
  document_type?: string | null;
  sort_order: number;
};

export type ContactMethodItem = {
  id: string;
  kind: string;
  label: string;
  value: string;
  sort_order: number;
};

export type BeyondContactInfo = {
  email: string | null;
  methods?: ContactMethodItem[];
};

export type TerminalClosing = {
  sign_off: string;
  command_line: string;
};

export type BeyondExperienceBackground = {
  image_url: string | null;
  image_alt: string;
};

export type BeyondContent = {
  philosophy: PhilosophyItem[];
  interests: InterestItem[];
  inspiration: InspirationItem[];
  contact: BeyondContactInfo;
  social_links: SocialLinkItem[];
  personal_resources: PersonalResourceItem[];
  terminal_closing: TerminalClosing;
  experience_background?: BeyondExperienceBackground | null;
  contact_section_intro?: string | null;
};

export type ContactMessagePayload = {
  name: string;
  email: string;
  message: string;
  website?: string;
};

export type ContactMessageResponse = {
  stored: boolean;
  notification_sent: boolean;
  message: string;
};