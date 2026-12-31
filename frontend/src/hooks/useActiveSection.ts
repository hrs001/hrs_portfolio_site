import { useEffect, useState } from "react";
import {
  getProgrammaticScrollAnchor,
  subscribeProgrammaticScroll,
} from "@/utils/scrollToSection";

/**
 * Tracks which portfolio section anchor is currently dominant in the viewport
 * when on `/`. Returns `"hero"` near the top of the page so `Portfolio` stays
 * active until the user scrolls into `#profile` and subsequent sections.
 */
export function useActiveSection(anchors: string[], enabled: boolean): string {
  const [activeAnchor, setActiveAnchor] = useState<string>("hero");

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      setActiveAnchor("hero");
      return;
    }

    const orderedIds = ["hero", ...anchors.filter((a) => a && a !== "hero")];

    const computeActive = () => {
      const locked = getProgrammaticScrollAnchor();
      if (locked) {
        setActiveAnchor((prev) => (prev === locked ? prev : locked));
        return;
      }

      if (window.scrollY < 120) {
        setActiveAnchor((prev) => (prev === "hero" ? prev : "hero"));
        return;
      }

      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      const docHeight = document.documentElement.scrollHeight;
      // If scrolled virtually to the bottom of the document, highlight the last published section
      if (window.scrollY + viewportHeight >= docHeight - 32 && orderedIds.length > 0) {
        for (let i = orderedIds.length - 1; i >= 0; i -= 1) {
          if (document.getElementById(orderedIds[i])) {
            const lastId = orderedIds[i];
            setActiveAnchor((prev) => (prev === lastId ? prev : lastId));
            return;
          }
        }
      }

      const triggerLine = Math.min(180, viewportHeight * 0.28);
      let current = "hero";
      for (const id of orderedIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerLine) {
          current = id;
        }
      }
      setActiveAnchor((prev) => (prev === current ? prev : current));
    };

    computeActive();

    let ticking = false;
    const onScrollOrResize = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(() => {
          computeActive();
          ticking = false;
        });
      }
    };

    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    const unsubscribeProgrammatic = subscribeProgrammaticScroll(computeActive);

    // Re-evaluate once async CMS sections mount
    const observer =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => computeActive())
        : null;
    const mainEl = document.getElementById("main-content");
    if (observer && mainEl) {
      observer.observe(mainEl, { childList: true, subtree: true });
    }

    return () => {
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      unsubscribeProgrammatic();
      observer?.disconnect();
    };
  }, [anchors, enabled]);

  return activeAnchor;
}
