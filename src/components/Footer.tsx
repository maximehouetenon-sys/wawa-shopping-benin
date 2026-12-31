import Link from "next/link";
import { MapPin, Clock, Phone, CreditCard } from "lucide-react";
import type { StoreSettingsDTO } from "@/lib/format";

export function Footer({ settings }: { settings: StoreSettingsDTO }) {
  return (
    <footer className="mt-auto bg-[#462446] text-[#FAF9F7] border-t border-[#462446]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <img
              src={settings.storeLogo || "/images/wawa-logo.svg"}
              alt={settings.storeName}
              className="w-10 h-10 rounded-full bg-white object-cover"
            />
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                {settings.storeName}
              </h3>
              <p className="text-xs text-[#E73E01] font-semibold">
                wawa.shoppingbenin.com
              </p>
            </div>
          </div>
          <p className="text-sm text-[#FAF9F7]/80 leading-relaxed mb-4">
            {settings.slogan}
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E73E01]/20 border border-[#E73E01]/40 text-xs font-semibold text-[#FAF9F7]">
            <CreditCard className="w-4 h-4 text-[#E73E01]" />
            Paiement sécurisé SebPay Africa
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <h4 className="font-bold text-white uppercase tracking-wider text-xs">
            Nos Boutiques au Bénin
          </h4>
          <p className="flex items-start gap-2 text-[#FAF9F7]/85">
            <MapPin className="w-4 h-4 text-[#E73E01] shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Cotonou (Tokpa) :</strong>{" "}
              {settings.tokpaAddress}
            </span>
          </p>
          <p className="flex items-start gap-2 text-[#FAF9F7]/85">
            <MapPin className="w-4 h-4 text-[#E73E01] shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Abomey-Calavi :</strong>{" "}
              {settings.calaviAddress}
            </span>
          </p>
          <p className="flex items-center gap-2 text-[#FAF9F7]/85">
            <Clock className="w-4 h-4 text-[#E73E01] shrink-0" />
            <span>{settings.hoursNote}</span>
          </p>
          <p className="flex items-center gap-2 text-[#FAF9F7]/85">
            <Phone className="w-4 h-4 text-[#E73E01] shrink-0" />
            <a
              href={`tel:${settings.phone.replace(/\s+/g, "")}`}
              className="hover:text-[#E73E01] font-semibold"
            >
              {settings.phone}
            </a>
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <h4 className="font-bold text-white uppercase tracking-wider text-xs">
            Informations
          </h4>
          <ul className="space-y-2 text-[#FAF9F7]/80">
            <li>
              <Link href="/compte" className="hover:text-[#E73E01]">
                Mon compte et suivi de commandes
              </Link>
            </li>
            <li>
              <Link href="/cgv" className="hover:text-[#E73E01]">
                Conditions Générales de Vente
              </Link>
            </li>
            <li>
              <Link href="/confidentialite" className="hover:text-[#E73E01]">
                Politique de Confidentialité
              </Link>
            </li>
            <li>
              <Link href="/mentions-legales" className="hover:text-[#E73E01]">
                Mentions Légales et Cookies
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 px-4 text-center text-xs text-[#FAF9F7]/65">
        © {new Date().getFullYear()} {settings.storeName}, Cotonou et Abomey-Calavi, Bénin.
      </div>
    </footer>
  );
}
