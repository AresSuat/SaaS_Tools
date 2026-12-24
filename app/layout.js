import { Fraunces, Source_Sans_3 } from "next/font/google";
import Link from "next/link";
import { BottomNav, Nav } from "../components/Nav.js";
import { getViewer } from "../lib/session.js";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-display",
});

const sans = Source_Sans_3({
  subsets: ["latin", "latin-ext"],
  variable: "--font-sans",
});

export const metadata = {
  title: "Teklif Defteri",
  description: "Ajanslar ve serbest çalışanlar için teklif, fatura ve vade hatırlatması.",
};

export default async function RootLayout({ children }) {
  const viewer = await getViewer();
  return (
    <html lang="tr" className={`${display.variable} ${sans.variable}`}>
      <body>
        <div className="shell">
          <header className="topbar">
            <Link href="/" className="brand">
              <strong>Teklif Defteri</strong>
              <span>Teklif, fatura ve tahsilat</span>
            </Link>
            <Nav />
            <div className="who">
              {viewer.verified ? viewer.name || viewer.email || "Hesap" : "Oturum yok"}
              {viewer.verified && viewer.simulated ? <div>Yerel önizleme</div> : null}
            </div>
          </header>
          <main className="page">{children}</main>
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
