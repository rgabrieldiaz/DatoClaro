import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { BRAND_CONFIG } from "@/config/brand";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
  description: BRAND_CONFIG.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-AR"
      className={`${newsreader.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#F9F9F7] font-sans text-[#111827]">
        <Navbar />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
        <footer className="mt-16 border-t border-[#E5E7EB] bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-[#4B5563] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-serif text-sm font-semibold text-[#111827]">
                {BRAND_CONFIG.name}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider">
                {BRAND_CONFIG.tagline}
              </span>
              <span className="font-mono text-[11px]">
                Licencia {BRAND_CONFIG.license}
              </span>
            </div>
            <div className="flex items-center gap-4 font-mono text-[11px]">
              <a
                href={BRAND_CONFIG.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0F766E] hover:underline"
              >
                Repositorio GitHub ↗
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
