"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useFrameSequence } from "@/hooks/useFrameSequence";

export default function FilmSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cap1Ref = useRef<HTMLDivElement>(null);
  const cap2Ref = useRef<HTMLDivElement>(null);
  const cap3Ref = useRef<HTMLDivElement>(null);
  const cap4Ref = useRef<HTMLDivElement>(null);
  const cap5Ref = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 600);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const { ready, draw } = useFrameSequence("salon");

  useEffect(() => {
    if (!trackRef.current || !canvasRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // Main scrub timeline — drives frame drawing
      const frame = { p: 0 };
      gsap.timeline({
        scrollTrigger: {
          trigger: trackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.8,
          onUpdate: (self) => {
            frame.p = self.progress;
            draw(canvasRef.current, frame.p);

            // Hide scroll cue after first 2%
            if (scrollCueRef.current) {
              scrollCueRef.current.style.opacity = self.progress < 0.02 ? "1" : "0";
            }

            // Caption visibility based on scroll progress
            const p = self.progress;
            const setCap = (el: HTMLDivElement | null, inP: number, holdP: number, outP: number) => {
              if (!el) return;
              let o = 0;
              if (p >= inP && p <= outP) {
                const rise = Math.max((holdP - inP) * 0.4, 0.01);
                const fall = Math.max((outP - holdP) * 0.5, 0.01);
                o = Math.min((p - inP) / rise, 1) * Math.min((outP - p) / fall, 1);
                o = Math.max(0, Math.min(1, o));
              }
              el.style.opacity = String(o.toFixed(3));
            };

            // Chapter captions — calibrated from manifest.json chapter fractions
            setCap(cap1Ref.current, -0.02, 0.05, 0.16);  // Opening title (hero)
            // cap2 removed — was overlapping with cap1
            setCap(cap3Ref.current, 0.22, 0.32, 0.42);   // Tools Close-Up — ends firmly before Blue Sofa
            setCap(cap4Ref.current, 0.56, 0.68, 0.80);   // Blue Sofa      (0.526→0.878)
            setCap(cap5Ref.current, 0.88, 0.93, 0.99);   // Jewellery      (0.870→1.000)
          },
        },
      });
    }, trackRef);

    return () => ctx.revert();
  }, [ready, draw]);

  return (
    <div ref={trackRef} style={{ height: isMobile ? "400vh" : "700vh" }} id="track">
      <div className="film-stage">
        {/* Dark bg while frames load */}
        <canvas ref={canvasRef} className="film-canvas" />

        {/* Dev placeholder — shown when no frames built yet */}
        {!ready && (
          <div className="canvas-placeholder">
            <div className="ph-brand">HS Beauty Care</div>
            <div className="ph-sub">Loading experience…</div>
          </div>
        )}

        {/* Placeholder when ready but no frame data */}
        {ready && (
          <div
            className="canvas-placeholder"
            style={{ display: "none" }}
            id="dev-placeholder"
          >
            <div className="ph-brand">HS Beauty Care</div>
            <div className="ph-sub">Add video frames to bring this to life</div>
          </div>
        )}

        {/* ── Captions ── */}
        {/* Ch1: Hero Title */}
        <div ref={cap1Ref} className="caption cap-center" style={{ opacity: 1 }}>
          <h2>HS Beauty Care</h2>
          <p>Where artistry meets elegance</p>
        </div>

        {/* Ch2: Salon Arrival — removed to avoid overlap with Ch1 */}
        <div ref={cap2Ref} className="caption cap-bottom-left" style={{ opacity: 0, display: "none" }}>
          <h2>Step Inside</h2>
          <p>A world apart</p>
        </div>

        {/* Ch3: The Chair */}
        <div ref={cap3Ref} className="caption cap-center" style={{ opacity: 0 }}>
          <h2>Your Throne Awaits</h2>
          <p>Crafted for the queen in you</p>
        </div>

        {/* Ch4: The Mural / Tools */}
        <div ref={cap4Ref} className="caption cap-bottom-left" style={{ opacity: 0 }}>
          <h2>Art in Every Detail</h2>
          <p>Heritage meets modern craft</p>
        </div>

        {/* Ch5: Final */}
        <div ref={cap5Ref} className="caption cap-center" style={{ opacity: 0 }}>
          <h2>Beauty, Revealed</h2>
          <p>Book your session today</p>
        </div>

        {/* Scroll cue */}
        <div ref={scrollCueRef} id="scroll-cue">
          <span>Scroll</span>
          <div className="arrow" />
        </div>
      </div>
    </div>
  );
}
