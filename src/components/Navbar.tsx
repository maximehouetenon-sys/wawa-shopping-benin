"use client";

import Link from "next/link";
import { ShoppingBag, Search, User } from "lucide-react";

interface NavbarProps {
  storeName: string;
  logoUrl: string;
  cartCount?: number;
  onOpenCart?: () => void;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}

export function Navbar({
  storeName,
  logoUrl,
  cartCount = 0,
  onOpenCart,
  searchQuery,
  onSearchChange,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E8E4DF] bg-[#FAF9F7]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2 sm:gap-4">
        <Link href="/" className="flex items-center gap-2 sm:gap-3 min-w-0 shrink group">
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white border border-[#E8E4DF] shadow-sm overflow-hidden flex items-center justify-center shrink-0">
            <img
              src={logoUrl || "/images/wawa-logo.svg"}
              alt={storeName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <span className="font-display text-sm sm:text-xl font-bold tracking-tight text-[#462446] block leading-none truncate">
              {storeName}
            </span>
            <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest text-[#E73E01] block truncate">
              Cotonou &amp; Calavi
            </span>
          </div>
        </Link>

        {onSearchChange && (
          <div className="hidden md:flex flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-[#5A626A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery ?? ""}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Rechercher un article (pagne, blender, sac, jouet...)"
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#E8E4DF] text-sm text-[#462446] placeholder:text-[#5A626A] focus:outline-none focus:border-[#E73E01]"
            />
          </div>
        )}

        <nav className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Link
            href="/compte"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full text-xs sm:text-sm font-semibold text-[#462446] hover:bg-white border border-transparent hover:border-[#E8E4DF] transition-colors"
          >
            <User className="w-4 h-4 text-[#E73E01]" />
            <span className="hidden sm:inline">Mon compte</span>
          </Link>
          {onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-[#E73E01] hover:bg-[#C83500] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Panier</span>
              <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-[#462446] text-white text-xs">
                {cartCount}
              </span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
