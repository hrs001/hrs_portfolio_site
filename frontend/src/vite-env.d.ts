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
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}