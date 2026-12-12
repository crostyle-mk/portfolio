import React, { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";

// --- IMPORT YOUR COMPONENTS ---
import GradeBackground from "./components/GradeBackground";
import Navbar from "./components/Navbar";
import Banner from "./components/Banner";
import Hero from "./components/Hero";
import Category from "./components/Category";
import CategoryShowcase from "./components/CategoryShowcase";
import Highlights from "./components/Highlights";
import About from "./components/About";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import WorkGallery from "./pages/WorkGallery";

import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

// ------------------------------------------------------
// HASH SCROLL FIX: smooth scroll to #highlights, etc.
// ------------------------------------------------------
function ScrollToHash() {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);

      if (el) {
        setTimeout(() => {
          el.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 50);
      }
    }
  }, [hash]);

  return null;
}

// ------------------------------------------------------
// MAIN APP
// ------------------------------------------------------
function App() {
  // false = OLD Category.jsx
  // true  = NEW CategoryShowcase.jsx
  const USE_NEW_CATEGORY_SYSTEM = true;

  return (
    <>
      <Router>
        <ScrollToHash />

        <div id="top"></div>

        <div className="scroll-smooth antialiased">
          {/* Preload critical assets */}
          <link rel="preload" href="/assets/me/portrait-shot.png" as="image" />
          <link rel="preload" href="/assets/fashion.mp4" as="video" />

          {/* Colour grade layer: sits behind everything */}
          <GradeBackground />

          <Navbar />

          <Routes>
            {/* HOME PAGE */}
            <Route
              path="/"
              element={
                <main className="flex flex-col">
                  <Banner />

                  <div className="order-5 md:order-none">
                    <About />
                  </div>

                  <Hero />

                  {USE_NEW_CATEGORY_SYSTEM ? <CategoryShowcase /> : <Category />}

                  <Highlights />

                  <div className="order-6 md:order-none">
                    <Contact />
                  </div>
                </main>
              }
            />

            {/* WORK GALLERY ROUTES */}
            <Route path="/:categoryName" element={<WorkGallery />} />
          </Routes>

          <Footer />
        </div>
      </Router>

      <Analytics />
      <SpeedInsights />
    </>
  );
}

export default App;