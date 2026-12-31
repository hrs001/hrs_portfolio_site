import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { hashToSectionId, scrollToSection, scrollToTop } from "@/utils/scrollToSection";

/**
 * Resets scroll to top on pathname transitions (e.g. `/` → `/projects`),
 * waits for homepage sections to mount, then scrolls to `#section`.
 * Hash-only history changes (including clearing a hash) stay in sync too.
 */
export function useScrollToHashOnNavigate() {
  const location = useLocation();
  const previousRef = useRef({
    pathname: location.pathname,
    hash: location.hash,
    ready: false,
  });

  useEffect(() => {
    const previous = previousRef.current;
    const pathnameChanged = previous.pathname !== location.pathname;
    const hashChanged = previous.hash !== location.hash;
    const isFirstRun = !previous.ready;

    previousRef.current = {
      pathname: location.pathname,
      hash: location.hash,
      ready: true,
    };

    const controller = new AbortController();

    if (location.pathname === "/") {
      const sectionId = hashToSectionId(location.hash);
      if (sectionId) {
        void scrollToSection(sectionId, controller.signal);
        return () => {
          controller.abort();
        };
      }

      if (!isFirstRun && (pathnameChanged || hashChanged)) {
        void scrollToTop(pathnameChanged, controller.signal);
      }

      return () => {
        controller.abort();
      };
    }

    if (pathnameChanged) {
      void scrollToTop(true, controller.signal);
    }

    return () => {
      controller.abort();
    };
  }, [location.pathname, location.hash]);
}
