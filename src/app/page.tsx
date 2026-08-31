"use client";

import dynamic from "next/dynamic";
import BrandPage from "@/components/BrandPage";
import Nav from "@/components/Nav";
import HeroSection from "@/components/sections/HeroSection";

// These components use window/document (Lenis) — must be client-only
const SmoothScroll = dynamic(() => import("@/components/SmoothScroll"), { ssr: false });

export default function Home() {
  return (
    <SmoothScroll>
      {/* Sticky nav — fades in after hero */}
      <Nav />

      {/* ── Hero image section ── */}
      <HeroSection />

      {/* ── Full brand homepage below the hero ── */}
      <BrandPage />
    </SmoothScroll>
  );
}

