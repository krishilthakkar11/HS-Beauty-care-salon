import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HS Beauty Care — Luxury Salon Experience",
  description:
    "HS Beauty Care is a premium Indian luxury salon offering expert hair styling, coloring, treatments, and bridal packages. Where artistry meets elegance.",
  keywords: "HS Beauty Care, luxury salon, hair styling, bridal packages, hair coloring, hair treatments",
  openGraph: {
    title: "HS Beauty Care — Luxury Salon Experience",
    description: "Premium Indian luxury salon — expert hair styling, coloring, treatments & bridal packages.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${cormorant.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
