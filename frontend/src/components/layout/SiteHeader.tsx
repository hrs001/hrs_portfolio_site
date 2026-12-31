import { useMemo, useState, type MouseEvent } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { portfolioSectionHref, scrollToSection, scrollToTop } from "@/utils/scrollToSection";
import { useActiveSection } from "@/hooks/useActiveSection";
import { useNavigation } from "@/hooks/useNavigation";
import { Menu, X } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Container } from "@/components/layout/Container";
import styles from "./SiteHeader.module.css";

function isModifiedClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const navigation = useNavigation();

  const brandName = navigation.data?.brand_name?.trim() || "Portfolio";
  const sections = useMemo(() => navigation.data?.sections ?? [], [navigation.data?.sections]);
  const routes = navigation.data?.routes ?? [];

  const isHome = location.pathname === "/";
  const sectionAnchors = useMemo(() => sections.map((s) => s.anchor), [sections]);
  const activeAnchor = useActiveSection(sectionAnchors, isHome);

  const closeMenu = () => setMenuOpen(false);

  const handleHomeTopClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isModifiedClick(event)) {
      closeMenu();
      return;
    }

    closeMenu();

    if (!isHome) {
      return;
    }

    event.preventDefault();
    if (location.hash) {
      navigate("/");
      return;
    }
    void scrollToTop(false);
  };

  const goToSection = (anchor: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (isModifiedClick(event)) {
      closeMenu();
      return;
    }

    event.preventDefault();
    closeMenu();

    if (isHome && location.hash === `#${anchor}`) {
      void scrollToSection(anchor);
      return;
    }

    navigate(portfolioSectionHref(anchor));
  };

  const portfolioIsActive = isHome && activeAnchor === "hero";

  const sectionLinks = sections.map((section) => {
    const isActive = isHome && activeAnchor === section.anchor;
    return (
      <Link
        key={section.id}
        to={portfolioSectionHref(section.anchor)}
        className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
        aria-current={isActive ? "location" : undefined}
        onClick={goToSection(section.anchor)}
      >
        {section.label}
      </Link>
    );
  });

  const routeLinks = routes.map((route) => (
    <NavLink
      key={route.id}
      to={route.path}
      className={({ isActive }) =>
        `${styles.navLink} ${isActive ? styles.navLinkActive : ""}`
      }
      onClick={closeMenu}
    >
      {route.label}
    </NavLink>
  ));

  return (
    <header className={styles.header}>
      <Container width="wide" className={styles.inner}>
        <Link to="/" className={styles.brand} onClick={handleHomeTopClick}>
          {brandName}
        </Link>

        <nav className={styles.nav} aria-label="Main">
          <NavLink
            to="/"
            end
            className={() =>
              `${styles.navLink} ${portfolioIsActive ? styles.navLinkActive : ""}`
            }
            onClick={handleHomeTopClick}
          >
            Portfolio
          </NavLink>
          {sectionLinks}
          {routeLinks}
        </nav>

        <div className={styles.controls}>
          <ThemeToggle />
          <IconButton
            className={styles.menuButton}
            label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
          </IconButton>
        </div>
      </Container>

      {menuOpen ? (
        <nav className={styles.mobileNav} aria-label="Mobile">
          <Link
            to="/"
            className={`${styles.mobileLink} ${portfolioIsActive ? styles.mobileLinkActive : ""}`}
            onClick={handleHomeTopClick}
          >
            Portfolio
          </Link>
          {sections.map((section) => {
            const isActive = isHome && activeAnchor === section.anchor;
            return (
              <Link
                key={section.id}
                to={portfolioSectionHref(section.anchor)}
                className={`${styles.mobileLink} ${isActive ? styles.mobileLinkActive : ""}`}
                onClick={goToSection(section.anchor)}
              >
                {section.label}
              </Link>
            );
          })}
          {routes.map((route) => (
            <NavLink
              key={route.id}
              to={route.path}
              className={({ isActive }) =>
                `${styles.mobileLink} ${isActive ? styles.mobileLinkActive : ""}`
              }
              onClick={closeMenu}
            >
              {route.label}
            </NavLink>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
