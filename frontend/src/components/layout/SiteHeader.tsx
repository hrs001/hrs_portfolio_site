import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { BEYOND_SECTION_ID } from "@/config/beyond";
import { CONTACT_SECTION_ID } from "@/config/contactSection";
import { FEATURED_WORK_SECTION_ID } from "@/config/hero";
import { JOURNEY_SECTION_ID } from "@/config/journey";
import { PROFILE_SECTION_ID } from "@/config/profile";
import { scrollToSection } from "@/utils/scrollToSection";
import { Menu, X } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Container } from "@/components/layout/Container";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const closeMenu = () => setMenuOpen(false);

  const goToSection = (sectionId: string) => (event: { preventDefault: () => void }) => {
    if (location.pathname === "/") {
      event.preventDefault();
      scrollToSection(sectionId);
    }
    closeMenu();
  };

  return (
    <header className={styles.header}>
      <Container width="wide" className={styles.inner}>
        <Link to="/" className={styles.brand} onClick={closeMenu}>
          Harsh Srivastava
        </Link>

        <nav className={styles.nav} aria-label="Main">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.navLinkActive : ""}`
            }
          >
            Portfolio
          </NavLink>
          <a href="/#profile" className={styles.navLink} onClick={goToSection(PROFILE_SECTION_ID)}>
            Profile
          </a>
          <a href="/#journey" className={styles.navLink} onClick={goToSection(JOURNEY_SECTION_ID)}>
            Journey
          </a>
          <a href="/#work" className={styles.navLink} onClick={goToSection(FEATURED_WORK_SECTION_ID)}>
            Work
          </a>
          <a href="/#beyond" className={styles.navLink} onClick={goToSection(BEYOND_SECTION_ID)}>
            Beyond
          </a>
          <a
            href="/#contact"
            className={styles.navLink}
            onClick={goToSection(CONTACT_SECTION_ID)}
          >
            Contact
          </a>
          <NavLink
            to="/projects"
            className={({ isActive }) =>
              `${styles.navLink} ${isActive ? styles.navLinkActive : ""}`
            }
          >
            Projects
          </NavLink>
        </nav>

        <div className={styles.controls}>
          <ThemeToggle />
          <IconButton
            className={styles.menuButton}
            label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
          </IconButton>
        </div>
      </Container>

      {menuOpen ? (
        <nav className={styles.mobileNav} aria-label="Mobile">
          <Link to="/" className={styles.mobileLink} onClick={closeMenu}>
            Portfolio
          </Link>
          <a href="/#profile" className={styles.mobileLink} onClick={goToSection(PROFILE_SECTION_ID)}>
            Profile
          </a>
          <a href="/#journey" className={styles.mobileLink} onClick={goToSection(JOURNEY_SECTION_ID)}>
            Journey
          </a>
          <a href="/#work" className={styles.mobileLink} onClick={goToSection(FEATURED_WORK_SECTION_ID)}>
            Work
          </a>
          <a href="/#beyond" className={styles.mobileLink} onClick={goToSection(BEYOND_SECTION_ID)}>
            Beyond
          </a>
          <a
            href="/#contact"
            className={styles.mobileLink}
            onClick={goToSection(CONTACT_SECTION_ID)}
          >
            Contact
          </a>
          <Link to="/projects" className={styles.mobileLink} onClick={closeMenu}>
            Projects
          </Link>
        </nav>
      ) : null}
    </header>
  );
}