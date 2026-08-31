"use client";

import { useEffect } from "react";

export default function BrandNav() {
  useEffect(() => {
    const nav = document.getElementById("brandnav");
    if (!nav) return;

    const onScroll = () => {
      nav.classList.toggle("scrolled", window.scrollY > 40);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav id="brandnav">
      <a href="#hero" className="mark" style={{ textDecoration: "none" }}>HS Beauty Care</a>
      <div className="links">
        <a href="#about">About</a>
        <a href="#services">Services</a>
        <a href="#bridal">Bridal</a>
        <a href="#gallery">Gallery</a>
        <a href="#reviews">Reviews</a>
      </div>
      <a className="navcta" href="#reserve">Book Session</a>
    </nav>
  );
}
