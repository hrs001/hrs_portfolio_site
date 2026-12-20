import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { scrollToSection } from "@/utils/scrollToSection";

/** Scrolls to `#section` after SPA navigation (e.g. `/projects` → `/#profile`). */
export function useScrollToHashOnNavigate() {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const sectionId = location.hash.replace(/^#/, "");
    if (!sectionId) return;

    const frame = requestAnimationFrame(() => {
      scrollToSection(sectionId);
    });

    return () => cancelAnimationFrame(frame);
  }, [location.pathname, location.hash]);
}