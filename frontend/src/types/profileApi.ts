/** Profile API — GET /api/v1/profile (Google Sheets cache). */

export type ProfileSocialLinkApi = {
  id: string;
  platform: string;
  label: string;
  url: string;
  icon: string | null;
  sort_order: number;
};

export type ProfileComponentsApi = {
  resume?: {
    label: string;
    file_url: string;
  };
  social_links?: {
    items: ProfileSocialLinkApi[];
  };
  availability?: {
    status: string;
    detail?: string | null;
  };
  contact_cta?: {
    label: string;
    href: string;
  };
};

export type ProfileApiResponse = {
  components: ProfileComponentsApi;
};