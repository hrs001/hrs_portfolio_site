import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { hashToSectionId, portfolioSectionHref, scrollToSection } from "@/utils/scrollToSection";

/**
 * Route-aware homepage section navigation.
 * Same-route hash updates are handled by `useScrollToHashOnNavigate`.
 */
export function usePortfolioSectionNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return useCallback(
    (sectionId: string) => {
      const currentSectionId = hashToSectionId(location.hash);
      if (location.pathname === "/" && currentSectionId === sectionId) {
        void scrollToSection(sectionId);
        return;
      }
      navigate(portfolioSectionHref(sectionId));
    },
    [location.hash, location.pathname, navigate],
  );
}
