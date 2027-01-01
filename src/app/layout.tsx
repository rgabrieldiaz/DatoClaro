import type { Metadata } from "next";
import Link from "next/link";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { BRAND_CONFIG } from "@/config/brand";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name.toUpperCase()} — ${BRAND_CONFIG.tagline.toUpperCase()}`,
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
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-white font-sans text-black antialiased">
        <Navbar />
        <main className="w-full">{children}</main>

        {/* Swiss Brutalist Footer */}
        <footer className="w-full border-t border-black bg-white">
          <div className="grid grid-cols-1 border-b border-black md:grid-cols-12">
            <div className="flex flex-col justify-between border-b border-black px-4 py-10 md:col-span-6 md:border-b-0 md:border-r md:px-6">
              <div className="mb-6 text-2xl font-black uppercase leading-none tracking-[-0.03em] md:text-4xl">
                {BRAND_CONFIG.name}®
              </div>
              <p className="max-w-md text-xs font-bold uppercase leading-relaxed tracking-widest">
                {BRAND_CONFIG.tagline}. Plataforma abierta y auditable para
                poner indicadores económicos de Argentina en su serie histórica
                completa.
              </p>
            </div>

            <div className="flex flex-col border-b border-black md:col-span-3 md:border-b-0 md:border-r">
              <div className="border-b border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6">
                DIRECTORY
              </div>
              <Link
                href="/"
                className="swiss-invert border-b border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6"
              >
                00 / DETECTOR
              </Link>
              <Link
                href="/tableros/inflacion-moneda"
                className="swiss-invert border-b border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6"
              >
                01 / TABLEROS
              </Link>
              <Link
                href="/comparar"
                className="swiss-invert border-b border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6"
              >
                02 / COMPARAR
              </Link>
              <Link
                href="/metodologia"
                className="swiss-invert px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6"
              >
                03 / METODOLOGÍA
              </Link>
            </div>

            <div className="flex flex-col md:col-span-3">
              <div className="border-b border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6">
                COLOPHON
              </div>
              <div className="flex justify-between border-b border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6">
                <span>LICENSE</span>
                <span>{BRAND_CONFIG.license}</span>
              </div>
              <div className="flex justify-between border-b border-black px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6">
                <span>GRID</span>
                <span>12 COLUMNS</span>
              </div>
              <a
                href={BRAND_CONFIG.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="swiss-invert flex justify-between px-4 py-3 text-xs font-bold uppercase tracking-widest md:px-6"
              >
                <span>SOURCE</span>
                <span>GITHUB ↗</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 px-4 py-4 text-xs font-bold uppercase tracking-widest tabular-nums sm:grid-cols-2 md:px-6">
            <div>© 2027 {BRAND_CONFIG.name.toUpperCase()}. OPEN DATA.</div>
            <div className="sm:text-right">SET IN PURE BLACK &amp; WHITE.</div>
          </div>
        </footer>
      </body>
    </html>
  );
}
