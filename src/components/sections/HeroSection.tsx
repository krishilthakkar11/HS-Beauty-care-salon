"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

export default function HeroSection() {
  const scrollCueRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      if (scrollCueRef.current) {
        scrollCueRef.current.style.opacity = window.scrollY > 80 ? "0" : "1";
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section className="hero-section" id="hero">
      {/* Background image */}
      <div className="hero-img-wrap">
        {/* Desktop Image (Horizontal) */}
        <Image
          src="/img/hero.jpg"
          alt="HS Beauty Care — Luxury salon interior"
          fill
          priority
          sizes="(max-width: 768px) 0vw, 100vw"
          className="hero-img hero-img-desktop"
          style={{ objectFit: "cover" }}
        />
        {/* Mobile Image (Vertical 9:16) */}
        <Image
          src="/img/hero-mobile.jpg"
          alt="HS Beauty Care — Luxury salon interior mobile view"
          fill
          priority
          sizes="(max-width: 768px) 100vw, 0vw"
          className="hero-img hero-img-mobile"
          style={{ objectFit: "cover" }}
        />
        {/* Gradient overlays for text contrast */}
        <div className="hero-overlay" />
      </div>

      {/* Hero content */}
      <div className="hero-content">
        <p className="hero-kicker">Welcome to</p>
        <h1 className="hero-title">HS Beauty Care</h1>
        <p className="hero-tagline">Where artistry meets elegance</p>
        <a className="cta-btn hero-cta" href="#reserve">
          <span>Book Your Session</span>
        </a>
      </div>

      {/* Scroll cue */}
      <div ref={scrollCueRef} id="scroll-cue">
        <span>Scroll</span>
        <div className="arrow" />
      </div>
    </section>
  );
}
