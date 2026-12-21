import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { scrollToSection } from "@/utils/scrollToSection";
import { useNavigation } from "@/hooks/useNavigation";
import { Menu, X } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Container } from "@/components/layout/Container";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigation = useNavigation();

  const brandName = navigation.data?.brand_name?.trim() || "Portfolio";
  const sections = navigation.data?.sections ?? [];
  const routes = navigation.data?.routes ?? [];

  const closeMenu = () => setMenuOpen(false);

  const goToSection = (anchor: string) => (event: { preventDefault: () => void }) => {
    if (location.pathname === "/") {
      event.preventDefault();
      scrollToSection(anchor);
    }
    closeMenu();
  };

  const sectionLinks = sections.map((section) => (
    <a
      key={section.id}
      href={`/#${section.anchor}`}
      className={styles.navLink}
      onClick={goToSection(section.anchor)}
    >
      {section.label}
    </a>
  ));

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
        <Link to="/" className={styles.brand} onClick={closeMenu}>
          {brandName}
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
            {menuOpen ? <X size={24} aria-hidden /> : <Menu size={24} aria-hidden />}
          </IconButton>
        </div>
      </Container>

      {menuOpen ? (
        <nav className={styles.mobileNav} aria-label="Mobile">
          <Link to="/" className={styles.mobileLink} onClick={closeMenu}>
            Portfolio
          </Link>
          {sections.map((section) => (
            <a
              key={section.id}
              href={`/#${section.anchor}`}
              className={styles.mobileLink}
              onClick={goToSection(section.anchor)}
            >
              {section.label}
            </a>
          ))}
          {routes.map((route) => (
            <Link
              key={route.id}
              to={route.path}
              className={styles.mobileLink}
              onClick={closeMenu}
            >
              {route.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}