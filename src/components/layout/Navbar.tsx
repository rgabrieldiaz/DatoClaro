"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND_CONFIG } from "@/config/brand";
import { SuperSwitch } from "@/components/layout/SuperSwitch";

const NAV_LINKS = [
  { href: "/", label: "01 / DETECTOR" },
  { href: "/tableros/inflacion-moneda", label: "02 / TABLEROS" },
  { href: "/comparar", label: "03 / COMPARAR" },
  { href: "/metodologia", label: "04 / METODOLOGÍA" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-black bg-white">
      <nav className="grid min-h-[56px] grid-cols-12 items-stretch">
        {/* Brand Cell */}
        <Link
          href="/"
          className="swiss-invert col-span-8 flex items-center border-r border-black px-4 text-sm font-black uppercase tracking-tight md:col-span-3 md:px-6 md:text-base"
        >
          {BRAND_CONFIG.name}®
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden items-stretch md:col-span-6 md:flex">
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href.startsWith("/tableros")
                  ? pathname.startsWith("/tableros")
                  : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`swiss-invert flex flex-1 items-center border-r border-black px-4 text-[11px] font-bold uppercase tracking-widest ${
                  isActive ? "bg-black text-white" : "bg-white text-black"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* SuperSwitch (Desktop) & Mobile Menu Button */}
        <div className="col-span-4 flex items-stretch justify-end md:col-span-3">
          <div className="hidden h-full w-full md:block">
            <Suspense
              fallback={<div className="h-full w-full bg-white" />}
            >
              <SuperSwitch />
            </Suspense>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            className="swiss-invert w-full px-4 text-xs font-bold uppercase tracking-widest md:hidden"
          >
            {mobileOpen ? "CERRAR [×]" : "MENU"}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-black bg-white md:hidden">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="swiss-invert block border-b border-black px-4 py-4 text-xs font-bold uppercase tracking-widest"
            >
              {item.label}
            </Link>
          ))}
          <div className="border-t border-black">
            <Suspense fallback={null}>
              <SuperSwitch />
            </Suspense>
          </div>
        </div>
      )}
    </header>
  );
}
