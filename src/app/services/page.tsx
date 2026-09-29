"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import initialSettings from "@/data/settings.json";

function parseServicePrice(rawPrice: string = "") {
  if (!rawPrice) return { prefix: "", value: "" };
  const trimmed = rawPrice.trim();
  const match = trimmed.match(/^(starting\s+from|starts?\s+from|starting|from)\s*(.*)$/i);
  if (match) {
    return {
      prefix: match[1].toUpperCase(),
      value: match[2].trim() || match[1],
    };
  }
  return {
    prefix: "",
    value: trimmed,
  };
}

export default function ServicesPage() {
  const [services, setServices] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(initialSettings);
  const [activeCategory, setActiveCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sRes, fRes] = await Promise.all([
          fetch("/api/admin/services", { cache: "no-store" }),
          fetch("/api/admin/founder", { cache: "no-store" }),
        ]);
        if (sRes.ok) setServices(await sRes.json());
        if (fRes.ok) {
          const fData = await fRes.json();
          if (fData.settings) setSettings(fData.settings);
        }
      } catch (err) {
        console.error("Error loading services data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const categories = ["All", ...Array.from(new Set(services.map((s) => s.category).filter(Boolean)))];

  const filteredServices = activeCategory === "All"
    ? services
    : services.filter((s) => s.category?.toLowerCase() === activeCategory.toLowerCase());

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
            href={waLink("Hello, I was browsing your services menu and would like to book an appointment.")}
            target="_blank"
            rel="noopener noreferrer"
            className="navcta"
          >
            Book Session
          </a>
        </div>
      </nav>

      {/* ── Hero Header ── */}
      <div className="gallery-page-header">
        <p className="kicker" style={{ letterSpacing: "0.3em" }}>Bespoke Rituals &amp; Treatments</p>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(36px, 5vw, 68px)", color: "var(--cream)", margin: "8px 0 16px" }}>
          Complete Services Menu
        </h1>
        <p className="lead" style={{ maxWidth: 680, margin: "0 auto 36px", color: "var(--text-dim)" }}>
          Indulge in our full suite of premium hair artistry, transformative skin therapies, luxury nail care, and bespoke makeup rituals.
        </p>

        {/* Category Filters */}
        <div className="cat-filter-wrap">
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

      {/* ── Services Grid ── */}
      <main className="services-page-grid">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="gallery-skeleton-card" style={{ height: 260 }} />
          ))
        ) : filteredServices.length === 0 ? (
          <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "60px 20px", color: "var(--text-dim)" }}>
            <p style={{ fontSize: 16 }}>No services found in this category.</p>
          </div>
        ) : (
          filteredServices.map((srv, idx) => {
            const { prefix, value } = parseServicePrice(srv.price);
            return (
              <div key={srv.id || idx} className="services-page-card">
                <div>
                  <span className="service-category-tag">{srv.category || "Treatment"}</span>
                  <div className="service-card-header">
                    <h3>{srv.name}</h3>
                    <div className="service-price-col">
                      <span className="service-price-prefix">{prefix || "\u00A0"}</span>
                      <span className="service-price-val">{value}</span>
                    </div>
                  </div>
                  <p className="service-desc">{srv.description}</p>
                </div>
              <div className="service-footer">
                <span className="service-duration">{srv.duration || "Bespoke Time"}</span>
                <a
                  href={waLink(`Hi, I would like to book an appointment for: ${srv.name} (${srv.price})`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="service-book-link"
                >
                  Book Session →
                </a>
              </div>
            </div>
          );
        })
      )}
      </main>

      {/* ── Booking Band ── */}
      <section className="cta-band" style={{ borderTop: "1px solid rgba(201, 149, 106, 0.15)" }}>
        <div>
          <p className="kicker">Personalized Consultation</p>
          <h2 style={{ marginBottom: 16 }}>Have questions about a specific treatment?</h2>
          <p className="lead" style={{ margin: "0 auto 28px", color: "var(--text-dim)" }}>
            Our stylists are here to recommend the perfect ritual for your hair and skin type.
          </p>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
            <a
              className="cta-btn"
              href={waLink("Hello, I would like to consult with a stylist about your services.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>💬 Inquire on WhatsApp</span>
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
