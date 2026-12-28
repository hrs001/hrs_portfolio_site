import type { BeyondContent } from "@/types/beyond";
import type {
  FeaturedWorkContentApi,
  HeroContentApi,
  JourneyContentApi,
  NavigationContentApi,
  ProfileOverviewContentApi,
} from "@/types/cmsApi";
import type { ProfileApiResponse } from "@/types/profileApi";
import type { ProjectPublic } from "@/types/project";

export type PublicPortfolioContentApi = {
  navigation: NavigationContentApi;
  hero: HeroContentApi | null;
  profile_overview: ProfileOverviewContentApi | null;
  profile: ProfileApiResponse | null;
  journey: JourneyContentApi | null;
  featured_work: FeaturedWorkContentApi | null;
  beyond: BeyondContent | null;
  projects: ProjectPublic[];
  featured_projects: ProjectPublic[];
};

export type PublicPortfolioSnapshotApi = {
  schema_version: 1;
  version: string;
  content_hash: string;
  content: PublicPortfolioContentApi;
};

export type PublishedSnapshotManifestApi = {
  schema_version: 1;
  version: string;
  content_hash: string;
  snapshot_url: string;
  published_at: string;
};

export type CmsSyncStatus =
  | "unchanged"
  | "published"
  | "cooldown"
  | "in_progress"
  | "unconfigured"
  | "failed";

export type CmsActivateResponseApi = {
  backend_ready: boolean;
  cms_checked: boolean;
  sync_status: CmsSyncStatus;
  content_changed: boolean;
  version: string | null;
  content_hash: string | null;
  snapshot_url: string | null;
  cooldown_remaining_seconds: number;
};
