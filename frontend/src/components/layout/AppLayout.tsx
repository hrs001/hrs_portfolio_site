import { Outlet } from "react-router-dom";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SkipLink } from "@/components/layout/SkipLink";
import { useScrollToHashOnNavigate } from "@/hooks/useScrollToHashOnNavigate";
import styles from "./AppLayout.module.css";

export function AppLayout() {
  useScrollToHashOnNavigate();

  return (
    <div className={styles.shell}>
      <SkipLink />
      <SiteHeader />
      <main id="main-content" className={styles.main}>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
