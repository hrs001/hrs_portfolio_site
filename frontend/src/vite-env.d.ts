/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_HERO_IMAGE_SRC?: string;
  readonly VITE_HERO_IMAGE_ALT?: string;
  readonly VITE_CONTACT_HREF?: string;
  readonly VITE_PROFILE_IMAGE_SRC?: string;
  readonly VITE_PROFILE_IMAGE_ALT?: string;
  readonly VITE_PROFILE_IMAGE_OBJECT_POSITION?: string;
  readonly VITE_PROFILE_LOGO_SRC?: string;
  readonly VITE_PROFILE_LOGO_ALT?: string;
  readonly VITE_RESUME_URL?: string;
  readonly VITE_LINKEDIN_URL?: string;
  readonly VITE_GITHUB_URL?: string;
  readonly VITE_KAGGLE_URL?: string;
  readonly VITE_HUGGINGFACE_URL?: string;
  readonly VITE_PROFILE_CONTACT_HREF?: string;
  readonly VITE_PROFILE_CONTACT_LABEL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}