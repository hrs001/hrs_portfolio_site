import { apiRequest } from "@/services/apiClient";
import type {
  FeaturedWorkContentApi,
  HeroContentApi,
  JourneyContentApi,
  NavigationContentApi,
  ProfileOverviewContentApi,
} from "@/types/cmsApi";

export function fetchNavigation() {
  return apiRequest<NavigationContentApi>("/navigation");
}

export function fetchHero() {
  return apiRequest<HeroContentApi>("/hero");
}

export function fetchProfileOverview() {
  return apiRequest<ProfileOverviewContentApi>("/profile/overview");
}

export function fetchFeaturedWork() {
  return apiRequest<FeaturedWorkContentApi>("/featured-work");
}

export function fetchJourney() {
  return apiRequest<JourneyContentApi>("/journey");
}