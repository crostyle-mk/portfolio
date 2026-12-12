import React, { useEffect, useRef, useState } from "react";
import styles from "./Banner.module.css";

const MOBILE_QUERY = "(max-width: 767px)";

// Read the screen size BEFORE the first render, so phones never load the desktop video
const getIsMobile = () =>
  typeof window !== "undefined" && window.matchMedia(MOBILE_QUERY).matches;

const Banner = () => {
  const [isMobile, setIsMobile] = useState(getIsMobile);

  const sectionRef = useRef(null);
  const bgRef = useRef(null);
  const videoRef = useRef(null);

  // ----------------------------------
  // Mobile detection (no resize spam)
  // ----------------------------------
  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // ----------------------------------
  // Parallax (desktop only, no React re-renders)
  // ----------------------------------
  useEffect(() => {
    if (isMobile) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduceMotion) return;

    const bg = bgRef.current;
    if (!bg) return;

    let ticking = false;

    const update = () => {
      const y = window.scrollY;
      // stop moving once the banner is far out of view
      if (y < window.innerHeight * 1.2) {
        bg.style.transform = `translate3d(0, ${y * 0.4}px, 0)`;
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      bg.style.transform = "";
    };
  }, [isMobile]);

  // ----------------------------------
  // Pause the video when the banner is off-screen
  // ----------------------------------
  useEffect(() => {
    if (isMobile) return;

    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [isMobile]);

  // ----------------------------------
  // Explore Portfolio: always scrolls, never gets "locked" on #category
  // ----------------------------------
  const handleExplore = (e) => {
    const target = document.getElementById("category");
    if (!target) return; // fallback to the normal #category link

    e.preventDefault();
    target.scrollIntoView({ behavior: "smooth", block: "start" });

    // keep the URL clean so the hash never gets stuck
    window.history.replaceState(null, "", window.location.pathname);
  };

  return (
    <section
      id="banner"
      ref={sectionRef}
      className={styles.luxuryBanner}
    >
      {/* BACKGROUND MEDIA */}
      <div
        ref={bgRef}
        className={styles.videoBackground}
        style={{ willChange: isMobile ? "auto" : "transform" }}
      >
        {isMobile ? (
          <>
            <img
              src="/assets/banner-mobile.jpg"
              alt="Cinematic mobile background"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
            <div className={styles.videoOverlay}></div>
          </>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              poster="/assets/banner-desktop.webp"
            >
              <source src="/assets/Logo.mp4" type="video/mp4" />
            </video>
            <div className={styles.videoOverlay}></div>
          </>
        )}
      </div>

      {/* CONTENT */}
      <div className={styles.contentWrapper}>
        <div className={`${styles.premiumBadge} ${styles.animateUp}`}>i am</div>

        <div className={styles.animateUp} style={{ animationDelay: "0.2s" }}>
          <h1 className={styles.mainName}>Mohammed Kareem</h1>
          <p className={styles.roleTitle}>photographer & videographer</p>
        </div>

        <div className={styles.animateUp} style={{ animationDelay: "0.4s" }}>
          <p className={styles.descriptionBox}>
            Dubai-based Visual Storyteller. Specializing in crafting high-end
            cinematic experiences.
          </p>
          <a
            href="#category"
            onClick={handleExplore}
            className={styles.luxuryCta}
          >
            EXPLORE PORTFOLIO
          </a>
        </div>
      </div>
    </section>
  );
};

export default Banner;