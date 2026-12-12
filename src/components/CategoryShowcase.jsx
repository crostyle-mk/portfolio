import React, {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useCallback,
} from "react";
import { Link } from "react-router-dom";
import styles from "./CategoryShowcase.module.css";

// ------------------------------------------------------
// Builds image list the same way WorkGallery does:
// /assets/{folder}/{prefix}{id}.jpg
// item = id (portrait) or [id, "landscape"]
// ------------------------------------------------------
const build = (folder, prefix, items) =>
  items.map((item) => {
    const [id, format = "portrait"] = Array.isArray(item) ? item : [item];
    return { src: `/assets/${folder}/${prefix}${id}.jpg`, format };
  });

// ------------------------------------------------------
// 5 CATEGORIES (same order, titles and paths as Category.jsx)
// ------------------------------------------------------
const CATEGORIES = [
  {
    id: 1,
    title: "Fashion & Lifestyle",
    type: "Cinematography",
    path: "/fashion",
    images: build("fashion", "f", [
      [1, "landscape"],
      4,
      2,
      [25, "landscape"],
      5,
      6,
      [24, "landscape"],
      18,
      [17, "landscape"],
      15,
      [13, "landscape"],
      21,
    ]),
  },
  {
    id: 2,
    title: "Events & Portraits",
    type: "Photography",
    path: "/events",
    images: build("events", "e", [
      [1, "landscape"],
      2,
      3,
      [22, "landscape"],
      4,
      12,
      [23, "landscape"],
      13,
      [24, "landscape"],
      [5, "landscape"],
      [6, "landscape"],
      14,
      11,
      7,
    ]),
  },
  {
    id: 3,
    title: "Product & Brand",
    type: "Commercial",
    path: "/product",
    images: build("product", "p", [
      [6, "landscape"],
      [7, "landscape"],
      10,
      9,
      [12, "landscape"],
      
      2,
      3,
      [11, "landscape"],
    ]),
  },
  {
    id: 4,
    title: "Street & Architecture",
    type: "Visual Art",
    path: "/street",
    images: build("street", "s", [
      [1, "landscape"],
      2,
      3,
      4,
      [8, "landscape"],
      5,
      7,
      6,
      [10, "landscape"],
      [11, "landscape"],
      [12, "landscape"],
      [13, "landscape"],
    ]),
  },
  {
    id: 5,
    title: "AI & Creative",
    type: "Creative Technology",
    path: "/ai-creative",
    images: build("ai-creative", "a", [
      [1, "landscape"],
      2,
      5,
      [7, "landscape"],
      3,
      [8, "landscape"],
      6,
      
      // add [id, "landscape"] for any landscape shots
    ]),
  },
];

// ------------------------------------------------------
// Mobile detection hook
// ------------------------------------------------------
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return isMobile;
};

// ------------------------------------------------------
// One infinite Highlights-style carousel per category
// ------------------------------------------------------
const CategoryCarousel = ({ category, isMobile }) => {
  const scrollRef = useRef(null);
  const rafId = useRef(null);
  const settleTimer = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { title, type, path, images } = category;
  const total = images.length;
  const hasMany = total > 1;

  // 3 copies for the circular effect (1 copy if only one image)
  const COPIES = hasMany ? 3 : 1;
  const loopImages = [];
  for (let c = 0; c < COPIES; c++) {
    images.forEach((img, i) => loopImages.push({ ...img, copy: c, idx: i }));
  }

  // distance between two neighbouring cards
  const getStep = () => {
    const c = scrollRef.current;
    if (!c || c.children.length < 2) return 0;
    return c.children[1].offsetLeft - c.children[0].offsetLeft;
  };

  const scroll = (direction) => {
    if (!scrollRef.current) return;
    const step = getStep() || (isMobile ? 288 : 508);
    scrollRef.current.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  // After scrolling stops, silently jump back to the middle copy
  const normalizePosition = useCallback(() => {
    const c = scrollRef.current;
    if (!c || !hasMany) return;

    const step = getStep();
    if (!step) return;

    const setWidth = step * total;
    const min = setWidth - step / 2;
    const max = 2 * setWidth - step / 2;

    let next = null;
    if (c.scrollLeft < min) next = c.scrollLeft + setWidth;
    else if (c.scrollLeft >= max) next = c.scrollLeft - setWidth;

    if (next !== null) {
      c.style.scrollSnapType = "none";
      c.scrollLeft = next;
      requestAnimationFrame(() => {
        if (scrollRef.current) scrollRef.current.style.scrollSnapType = "";
      });
    }
  }, [hasMany, total]);

  const handleScroll = useCallback(() => {
    // find the centered card
    if (!rafId.current) {
      rafId.current = requestAnimationFrame(() => {
        const container = scrollRef.current;
        if (!container) {
          rafId.current = null;
          return;
        }

        const center = container.scrollLeft + container.offsetWidth / 2;
        const containerRect = container.getBoundingClientRect();

        let closestIndex = 0;
        let minDistance = Infinity;

        Array.from(container.children).forEach((child, index) => {
          const rect = child.getBoundingClientRect();
          const childCenter =
            rect.left -
            containerRect.left +
            rect.width / 2 +
            container.scrollLeft;

          const distance = Math.abs(center - childCenter);
          if (distance < minDistance) {
            minDistance = distance;
            closestIndex = index;
          }
        });

        setActiveIndex(closestIndex % total);
        rafId.current = null;
      });
    }

    // when scrolling settles, loop back to the middle copy
    if (hasMany) {
      clearTimeout(settleTimer.current);
      settleTimer.current = setTimeout(normalizePosition, 140);
    }
  }, [total, hasMany, normalizePosition]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      container.removeEventListener("scroll", handleScroll);
      clearTimeout(settleTimer.current);
      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
        rafId.current = null;
      }
    };
  }, [handleScroll]);

  // Start on the first image of the middle copy
  useLayoutEffect(() => {
    const c = scrollRef.current;
    if (!c) return;

    c.style.scrollSnapType = "none";
    if (hasMany) {
      const step = getStep();
      c.scrollLeft = step * total;
    } else {
      c.scrollLeft = 0;
    }
    setActiveIndex(0);
    requestAnimationFrame(() => {
      if (scrollRef.current) scrollRef.current.style.scrollSnapType = "";
    });
  }, [isMobile, hasMany, total]);

  const sidePadding = isMobile
    ? "calc((100vw - 280px) / 2)"
    : "calc((100vw - 500px) / 2)";

  return (
    <div className={styles.categoryBlock}>
       {/* Header */}
      <div className="relative px-[6%] mb-2 md:mb-10 flex flex-col items-center justify-center gap-3 text-center translate-y-6 md:translate-y-20">
        <div>
          <span className="block text-zinc-600 text-[10px] md:text-xs uppercase tracking-[0.5em] mb-2">
            {type}
          </span>
          <h3
            className="text-white text-2xl md:text-5xl font-bold uppercase tracking-tighter"
            style={{ fontFamily: "Syncopate, sans-serif" }}
          >
            {title}
          </h3>
        </div>

        <Link
          to={path}
          className={`${styles.viewAll} md:absolute md:right-[6%] md:bottom-0`}
        >
          View all
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Link>
      </div>

      {/* Carousel */}
      <div className="relative w-full">
        {!isMobile && hasMany && (
          <>
            <button
              type="button"
              aria-label={`Previous ${title} image`}
              onClick={() => scroll("left")}
              className={styles.arrowButton}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>

            <button
              type="button"
              aria-label={`Next ${title} image`}
              onClick={() => scroll("right")}
              className={`${styles.arrowButton} ${styles.rightArrow}`}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </>
        )}

        <div
          ref={scrollRef}
          className={`flex gap-2 ${styles.noScrollbar} snap-x snap-mandatory items-end outline-none pb-20 ${
            isMobile ? "overflow-x-auto" : "overflow-x-hidden select-none"
          }`}
          style={{
            height: isMobile ? "400px" : "650px",
            paddingLeft: sidePadding,
            paddingRight: sidePadding,
            scrollPaddingLeft: sidePadding,
            scrollPaddingRight: sidePadding,
            WebkitOverflowScrolling: "touch",
          }}
        >
          {loopImages.map((img) => {
            const isActive = img.idx === activeIndex;
            const isLandscape = img.format === "landscape";

            return (
              <div
                key={`${category.id}-${img.copy}-${img.idx}`}
                className="flex-none snap-center relative"
                style={{
                  width: isMobile ? "280px" : "500px",
                  height: isMobile ? "280px" : "500px",
                }}
              >
                <Link
                  to={path}
                  aria-label={`Open ${title}`}
                  className={`${styles.card} ${styles.zoomContainer} ${
                    isActive ? styles.cardActive : styles.cardInactive
                  }`}
                  style={{
                    width:
                      isActive && isLandscape
                        ? isMobile
                          ? "130%"
                          : "160%"
                        : "95%",
                    left:
                      isActive && isLandscape
                        ? isMobile
                          ? "-15%"
                          : "-30%"
                        : "0%",
                    height: isActive && isLandscape ? "90%" : "100%",
                    top: isActive && isLandscape ? "5%" : "10%",
                  }}
                >
                  <img
                    src={img.src}
                    alt={`${title} ${img.idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className={`${styles.zoomImage} w-full h-full object-cover`}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                      if (e.currentTarget.parentElement) {
                        e.currentTarget.parentElement.style.backgroundColor =
                          "#27272a";
                      }
                    }}
                  />
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {/* Progress dashes (one per real image) */}
      {hasMany && (
        <div className="flex flex-wrap justify-center items-center gap-2 px-[6%] mt-0 md:mt-6 mb-4 md:mb-6">
          {images.map((_, i) => (
            <div
              key={i}
              className={`h-[2px] rounded-full transition-all duration-500 ${
                i === activeIndex
                  ? "w-8 bg-white opacity-100"
                  : "w-3 bg-white/20 opacity-50"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ------------------------------------------------------
// MAIN COMPONENT
// ------------------------------------------------------
const CategoryShowcase = () => {
  const isMobile = useIsMobile();

  return (
    <section
      id="category"
      className="py-10 md:py-20 bg-transparent relative overflow-hidden"
    >
      {CATEGORIES.map((category) => (
        <CategoryCarousel
          key={category.id}
          category={category}
          isMobile={isMobile}
        />
      ))}
    </section>
  );
};

export default CategoryShowcase;