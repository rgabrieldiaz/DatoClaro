"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND_CONFIG } from "@/config/brand";
import { SuperSwitch } from "@/components/layout/SuperSwitch";

const NAV_LINKS = [
  { href: "/", label: "Detector" },
  { href: "/tableros/inflacion-moneda", label: "Tableros" },
  { href: "/comparar", label: "Comparar" },
  { href: "/metodologia", label: "Metodología" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E5E7EB] bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-baseline gap-2.5 shrink-0">
            <span className="font-serif text-xl font-semibold tracking-tight text-[#111827]">
              {BRAND_CONFIG.name}
            </span>
            <span className="hidden border border-[#E5E7EB] bg-[#F9F9F7] px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#4B5563] sm:inline-block">
              {BRAND_CONFIG.shortLabel}
            </span>
          </Link>

          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-1 md:flex"
          >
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
                  className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-[#F9F9F7] text-[#111827] border border-[#E5E7EB]"
                      : "text-[#4B5563] hover:text-[#111827]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block">
          <Suspense
            fallback={
              <div className="h-8 w-64 rounded-md border border-[#E5E7EB] bg-[#F9F9F7]" />
            }
          >
            <SuperSwitch />
          </Suspense>
        </div>
      </div>

      {/* Barra secundaria limpia en móvil/tablet */}
      <div className="flex flex-col gap-2 border-t border-[#E5E7EB] bg-[#F9F9F7] px-4 py-2 lg:hidden">
        <nav
          aria-label="Navegación móvil"
          className="flex items-center gap-2 overflow-x-auto"
        >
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
                className={`shrink-0 rounded px-2.5 py-1 text-xs font-medium md:hidden ${
                  isActive
                    ? "bg-white text-[#111827] border border-[#E5E7EB]"
                    : "text-[#4B5563]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex justify-start sm:justify-end">
          <Suspense
            fallback={
              <div className="h-8 w-56 rounded-md border border-[#E5E7EB] bg-white" />
            }
          >
            <SuperSwitch />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
