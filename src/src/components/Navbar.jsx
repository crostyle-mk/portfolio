import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import styles from "./Navbar.module.css";

const NAV_LINKS = [
  { name: "Home", target: "#top" },
  { name: "Works", target: "#category" },
  { name: "About", target: "#about" },
  { name: "Contact", target: "#contact" },
];

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const navRef = useRef(null);
  const pendingTarget = useRef(null);
  const rafScroll = useRef(null);
  const rafNav = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();

  // navbar background state
  useEffect(() => {
    const handleScroll = () => {
      if (rafScroll.current !== null) return;
      rafScroll.current = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 20);
        rafScroll.current = null;
      });
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafScroll.current !== null) cancelAnimationFrame(rafScroll.current);
    };
  }, []);

  // lock page scroll only while the mobile menu is open
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  // close the menu on Escape, or if the screen grows to desktop width
  useEffect(() => {
    if (!menuOpen) return;

    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    const onResize = () => window.innerWidth >= 768 && setMenuOpen(false);

    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  // cancel any pending jump on unmount
  useEffect(() => {
    return () => {
      if (rafNav.current !== null) cancelAnimationFrame(rafNav.current);
    };
  }, []);

  // Scrolls to a section, leaving room for the navbar's real height.
  // Retries for ~0.5s so it also works right after changing pages.
  const scrollToTarget = useCallback((target) => {
    if (rafNav.current !== null) cancelAnimationFrame(rafNav.current);

    let tries = 0;
    const attempt = () => {
      rafNav.current = null;

      if (target === "#top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const el = document.querySelector(target);

      if (!el) {
        if (tries++ < 30) {
          rafNav.current = requestAnimationFrame(attempt);
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }

      const navHeight = navRef.current ? navRef.current.offsetHeight : 0;
      const top = el.getBoundingClientRect().top + window.scrollY - navHeight;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    };

    attempt();
  }, []);

  // came from another page (e.g. /fashion): scroll once Home is rendered
  useEffect(() => {
    if (location.pathname === "/" && pendingTarget.current) {
      const target = pendingTarget.current;
      pendingTarget.current = null;
      scrollToTarget(target);
    }
  }, [location.pathname, scrollToTarget]);

  const handleLinkClick = useCallback(
    (e, target) => {
      e.preventDefault();
      setMenuOpen(false);

      if (location.pathname !== "/") {
        pendingTarget.current = target;
        navigate("/");
        return;
      }

      // clear any old #hash so a refresh doesn't jump back to it
      if (location.hash) {
        navigate("/", { replace: true });
      }

      // one frame lets the menu close and the page unlock before measuring
      requestAnimationFrame(() => scrollToTarget(target));
    },
    [location.pathname, location.hash, navigate, scrollToTarget]
  );

  return (
    <>
      <nav
        ref={navRef}
        className={`${styles.navbar} ${scrolled ? styles.scrolled : ""}`}
      >
        <div className={styles.navbarInner}>
          <a
            href="#top"
            className={styles.navbarLogo}
            onClick={(e) => handleLinkClick(e, "#top")}
          >
            crostyle.mk
          </a>

          <ul className={styles.navbarLinks}>
            {NAV_LINKS.map((link) => (
              <li key={link.name}>
                <a
                  href={link.target}
                  onClick={(e) => handleLinkClick(e, link.target)}
                >
                  {link.name}
                </a>
              </li>
            ))}
          </ul>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            className={`${styles.hamburger} ${menuOpen ? styles.open : ""}`}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className={styles.hamburgerLine} />
            <span className={styles.hamburgerLine} />
            <span className={styles.hamburgerLine} />
          </button>
        </div>
      </nav>

      <div
        className={`${styles.mobileMenu} ${menuOpen ? styles.open : ""}`}
        aria-hidden={!menuOpen}
      >
        <ul className={styles.mobileMenuLinks}>
          {NAV_LINKS.map((link) => (
            <li key={link.name}>
              <a
                href={link.target}
                onClick={(e) => handleLinkClick(e, link.target)}
              >
                {link.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
};

export default Navbar;