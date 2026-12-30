"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie } from "lucide-react";

const COOKIE_KEY = "wawa_cookie_consent_v1";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COOKIE_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  function saveChoice(choice: "all" | "essential") {
    try {
      window.localStorage.setItem(
        COOKIE_KEY,
        JSON.stringify({ choice, date: new Date().toISOString() })
      );
      document.cookie = `wawa_consent=${choice}; path=/; max-age=${
        180 * 24 * 60 * 60
      }; SameSite=Lax`;
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Gestion des cookies"
      className="fixed bottom-4 left-4 right-4 z-50 max-w-2xl mx-auto rounded-2xl bg-[#264653] text-[#F4EDE4] border border-white/15 shadow-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E76F51]/20 text-[#E76F51] flex items-center justify-center shrink-0 mt-0.5">
            <Cookie className="w-5 h-5" />
          </div>
          <div className="text-xs sm:text-sm leading-relaxed">
            <p className="font-bold text-white mb-0.5">
              Cookies et confidentialité
            </p>
            <p className="text-[#F4EDE4]/85">
              Nous utilisons des cookies nécessaires au panier, à la sécurité de
              votre session et au paiement SebPay Africa.{" "}
              <Link
                href="/confidentialite"
                className="underline text-[#E76F51] font-semibold"
              >
                En savoir plus
              </Link>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => saveChoice("essential")}
            className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Essentiels uniquement
          </button>
          <button
            type="button"
            onClick={() => saveChoice("all")}
            className="px-4 py-2 rounded-full bg-[#E76F51] hover:bg-[#D1583A] text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Tout accepter
          </button>
        </div>
      </div>
    </div>
  );
}
