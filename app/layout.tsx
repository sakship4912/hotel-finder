import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SITE_NAME, siteUrl } from "../lib/site.ts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${SITE_NAME}: describe your stay, find your hotel`, template: `%s | ${SITE_NAME}` },
  description: "Describe the stay you want in plain English and find hotels that match it.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header>
          <Link href="/">{SITE_NAME}</Link>
          <nav aria-label="Main"><Link href="/saved" prefetch={false}>Saved hotels</Link></nav>
        </header>
        <main id="main">{children}</main>
        <footer>A demonstration project. The hotels are invented.</footer>
      </body>
    </html>
  );
}
