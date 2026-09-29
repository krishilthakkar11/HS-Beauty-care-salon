"use client";

import { useEffect, useState } from "react";

export default function BrandNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 30);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav id="brandnav" className={scrolled ? "scrolled" : "transparent-nav"}>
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
