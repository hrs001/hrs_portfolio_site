import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowUp } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { useNavigation } from "@/hooks/useNavigation";
import { scrollToTop } from "@/utils/scrollToSection";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const brandName = navigation.data?.brand_name?.trim() || "Harsh Srivastava";
  const hasProjectsRoute = (navigation.data?.routes ?? []).some((r) => r.path === "/projects");
  const isProjectsPage = location.pathname === "/projects";
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <Container width="wide" className={styles.inner}>
        <p className={styles.meta}>
          <span className={styles.prompt} aria-hidden>
            $
          </span>{" "}
          <span>
            © {year} {brandName}
          </span>
        </p>

        <nav className={styles.links} aria-label="Footer">
          {isProjectsPage ? (
            <>
              <Link to="/" className={styles.link}>
                Portfolio
              </Link>
              <Link to="/#contact" className={styles.link}>
                Contact
              </Link>
            </>
          ) : hasProjectsRoute ? (
            <Link to="/projects" className={styles.link}>
              Project Archive
            </Link>
          ) : null}

          <button
            type="button"
            className={styles.backToTop}
            onClick={() => {
              if (location.pathname === "/" && location.hash) {
                navigate("/");
                return;
              }
              void scrollToTop(false);
            }}
          >
            <span>Back to top</span>
            <ArrowUp size={14} aria-hidden />
          </button>
        </nav>
      </Container>
    </footer>
  );
}
