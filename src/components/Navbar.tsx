"use client";

import Link from "next/link";
import { ShoppingBag, Search, User, ShieldCheck, Phone } from "lucide-react";

interface NavbarProps {
  storeName: string;
  logoUrl: string;
  announcementText: string;
  phone: string;
  cartCount?: number;
  onOpenCart?: () => void;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}

export function Navbar({
  storeName,
  logoUrl,
  announcementText,
  phone,
  cartCount = 0,
  onOpenCart,
  searchQuery,
  onSearchChange,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#264653]/12 bg-[#F4EDE4]/95 backdrop-blur-md">
      <div className="bg-[#264653] text-[#F4EDE4] text-xs py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <p className="font-medium tracking-wide truncate">{announcementText}</p>
          <a
            href={`tel:${phone.replace(/\s+/g, "")}`}
            className="inline-flex items-center gap-1.5 font-semibold text-[#F4EDE4] hover:text-[#E76F51] transition-colors shrink-0"
          >
            <Phone className="w-3.5 h-3.5 text-[#E76F51]" />
            {phone}
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2 sm:gap-4">
        <Link href="/" className="flex items-center gap-2 sm:gap-3 min-w-0 shrink group">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white border border-[#264653]/15 shadow-sm overflow-hidden flex items-center justify-center shrink-0">
            <img
              src={logoUrl || "/images/wawa-logo.svg"}
              alt={storeName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <span className="font-display text-sm sm:text-xl font-bold tracking-tight text-[#264653] block leading-none truncate">
              {storeName}
            </span>
            <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest text-[#E76F51] block truncate">
              Cotonou • Calavi
            </span>
          </div>
        </Link>

        {onSearchChange && (
          <div className="hidden md:flex flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-[#526A73] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery ?? ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Rechercher un article (pagne, blender, sac, jouet...)"
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#264653]/15 text-sm text-[#264653] placeholder:text-[#526A73] focus:outline-none focus:border-[#E76F51]"
            />
          </div>
        )}

        <nav className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Link
            href="/compte"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full text-xs sm:text-sm font-semibold text-[#264653] hover:bg-white/80 border border-transparent hover:border-[#264653]/12 transition-colors"
          >
            <User className="w-4 h-4 text-[#E76F51]" />
            <span className="hidden sm:inline">Compte</span>
          </Link>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full text-xs sm:text-sm font-semibold text-[#264653] hover:bg-white/80 border border-transparent hover:border-[#264653]/12 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[#264653]" />
            <span className="hidden sm:inline">Admin</span>
          </Link>
          {onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-[#E76F51] hover:bg-[#D1583A] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Panier</span>
              <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-[#264653] text-white text-xs">
                {cartCount}
              </span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
