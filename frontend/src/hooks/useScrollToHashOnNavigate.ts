import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { scrollToSection, scrollToTop } from "@/utils/scrollToSection";

/**
 * Resets scroll to top on pathname transitions (e.g. `/` → `/projects?project=...`),
 * and smooth-scrolls to `#section` when a hash target is present.
 */
export function useScrollToHashOnNavigate() {
  const location = useLocation();
  const prevPathnameRef = useRef(location.pathname);

  useEffect(() => {
    const pathnameChanged = prevPathnameRef.current !== location.pathname;
    prevPathnameRef.current = location.pathname;

    if (location.hash) {
      const sectionId = location.hash.replace(/^#/, "");
      if (sectionId) {
        const frame = requestAnimationFrame(() => {
          scrollToSection(sectionId);
        });
        return () => cancelAnimationFrame(frame);
      }
    }

    if (pathnameChanged) {
      scrollToTop(true);
    }
  }, [location.pathname, location.hash]);
}
