"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import initialGallery from "@/data/gallery.json";
import initialSettings from "@/data/settings.json";

export default function GalleryPage() {
  const [gallery, setGallery] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(initialSettings);
  const [activeCategory, setActiveCategory] = useState("All");
  const [lightboxItem, setLightboxItem] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [gRes, fRes] = await Promise.all([
          fetch("/api/admin/gallery", { cache: "no-store" }),
          fetch("/api/admin/founder", { cache: "no-store" }),
        ]);
        if (gRes.ok) setGallery(await gRes.json());
        if (fRes.ok) {
          const fData = await fRes.json();
          if (fData.settings) setSettings(fData.settings);
        }
      } catch (err) {
        console.error("Error loading gallery data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const categories = ["All", ...Array.from(new Set(gallery.map((g) => g.category).filter(Boolean)))];

  const filteredGallery = activeCategory === "All"
    ? gallery
    : gallery.filter((g) => g.category?.toLowerCase() === activeCategory.toLowerCase());

  const waLink = (msg: string) =>
    `https://wa.me/${settings.whatsapp || "919727961680"}?text=${encodeURIComponent(msg)}`;

  return (
    <div className="gallery-page-container">
      {/* ── Top Luxury Navigation Bar ── */}
      <nav className="gallery-nav-bar">
        <div className="nav-left">
          <Link
            href="/"
            className="navcta"
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            ← Back
          </Link>
        </div>
        <Link href="/" className="nav-center">
          {settings.brandName || "HS Beauty Care"}
        </Link>
        <div className="nav-right">
          <a
            href={waLink("Hello, I was browsing your gallery and would like to book an appointment.")}
            target="_blank"
            rel="noopener noreferrer"
            className="navcta"
          >
            Book Session
          </a>
        </div>
      </nav>

      {/* ── Hero Title ── */}
      <div className="gallery-page-header">
        <p className="kicker" style={{ letterSpacing: "0.3em" }}>Visual Elegance</p>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(36px, 5vw, 68px)", color: "var(--cream)", margin: "8px 0 16px" }}>
          The Complete Gallery
        </h1>
        <p className="lead" style={{ maxWidth: 640, margin: "0 auto 36px", color: "var(--text-dim)" }}>
          Immerse yourself in our portfolio of regal bridal transformations, bespoke hair artistry, and luxury salon moments.
        </p>

        {/* Category Filters */}
        <div className="cat-filter-wrap" style={{ justifyContent: "center" }}>
          {categories.map((cat) => (
            <button
              key={cat}
              className={`cat-pill ${activeCategory === cat ? "active" : ""}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ── Gallery Grid (4-5 columns on Desktop, 2 on Mobile) ── */}
      <main className="gallery-two-col-grid">
        {loading ? (
          // Skeleton loading cards while fetching from database
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="gallery-skeleton-card" />
          ))
        ) : filteredGallery.length === 0 ? (
          <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "60px 20px", color: "var(--text-dim)" }}>
            <p style={{ fontSize: 16 }}>No items in this category yet.</p>
          </div>
        ) : (
          filteredGallery.map((item, idx) => {
            const isVideo = item.type === "video" || item.image?.match(/\.(mp4|webm|ogg|mov)$/i);

            return (
              <div
                key={item.id || idx}
                className="gallery-card-item"
                style={{ cursor: isVideo ? "default" : "pointer" }}
                onClick={() => {
                  if (!isVideo) setLightboxItem(item);
                }}
              >
                {isVideo ? (
                  <>
                    <div className="gallery-video-badge">▶ Video Reel</div>
                    <video
                      src={item.image}
                      controls
                      playsInline
                      preload="metadata"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  </>
                ) : (
                  <Image
                    src={item.image || "/img/hero.jpg"}
                    alt={item.title || "HS Beauty Care Gallery"}
                    fill
                    sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw"
                  />
                )}

                <div className="gallery-item-overlay">
                  <h4>{item.title || "Salon Highlight"}</h4>
                  <span>{item.category || "Artistry"}</span>
                </div>
              </div>
            );
          })
        )}
      </main>

      {/* ── Lightbox Modal for Zooming Images ── */}
      {lightboxItem && (
        <div className="lightbox-modal" onClick={() => setLightboxItem(null)}>
          <button className="lightbox-close" onClick={() => setLightboxItem(null)}>✕</button>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <img
              src={lightboxItem.image}
              alt={lightboxItem.title || "Gallery"}
            />
            <div className="lightbox-caption">
              <h3>{lightboxItem.title}</h3>
              <span>{lightboxItem.category}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Booking Band ── */}
      <section className="cta-band" style={{ borderTop: "1px solid rgba(201, 149, 106, 0.15)" }}>
        <div>
          <p className="kicker">Ready For Your Transformation?</p>
          <h2 style={{ marginBottom: 16 }}>Let our master stylists create your bespoke look.</h2>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", marginTop: 24, flexWrap: "wrap" }}>
            <a
              className="cta-btn"
              href={waLink("Hello, I would like to book an appointment at HS Beauty Care.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>💬 Book on WhatsApp</span>
            </a>
            <Link
              href="/"
              className="cta-btn"
              style={{ background: "transparent", border: "1px solid var(--gold)" }}
            >
              <span>← Back to Home</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="site-footer">
        <p className="footer-fine" style={{ textAlign: "center", margin: 0 }}>
          © {new Date().getFullYear()} {settings.brandName || "HS Beauty Care"}. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
