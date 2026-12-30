import Link from "next/link";
import { MapPin, Clock, Phone, CreditCard } from "lucide-react";
import type { StoreSettingsDTO } from "@/lib/format";

export function Footer({ settings }: { settings: StoreSettingsDTO }) {
  return (
    <footer className="mt-auto bg-[#264653] text-[#F4EDE4] border-t border-[#264653]">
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
              <p className="text-xs text-[#E76F51] font-semibold">
                wawa.shoppingbenin.com
              </p>
            </div>
          </div>
          <p className="text-sm text-[#F4EDE4]/80 leading-relaxed mb-4">
            {settings.slogan}
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E76F51]/20 border border-[#E76F51]/40 text-xs font-semibold text-[#F4EDE4]">
            <CreditCard className="w-4 h-4 text-[#E76F51]" />
            Paiement 100% sécurisé via SebPay Africa
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <h4 className="font-bold text-white uppercase tracking-wider text-xs">
            Nos Boutiques au Bénin
          </h4>
          <p className="flex items-start gap-2 text-[#F4EDE4]/85">
            <MapPin className="w-4 h-4 text-[#E76F51] shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Cotonou (Tokpa) :</strong>{" "}
              {settings.tokpaAddress}
            </span>
          </p>
          <p className="flex items-start gap-2 text-[#F4EDE4]/85">
            <MapPin className="w-4 h-4 text-[#E76F51] shrink-0 mt-0.5" />
            <span>
              <strong className="text-white">Abomey-Calavi :</strong>{" "}
              {settings.calaviAddress}
            </span>
          </p>
          <p className="flex items-center gap-2 text-[#F4EDE4]/85">
            <Clock className="w-4 h-4 text-[#E76F51] shrink-0" />
            <span>{settings.hoursNote}</span>
          </p>
          <p className="flex items-center gap-2 text-[#F4EDE4]/85">
            <Phone className="w-4 h-4 text-[#E76F51] shrink-0" />
            <a
              href={`tel:${settings.phone.replace(/\s+/g, "")}`}
              className="hover:text-[#E76F51] font-semibold"
            >
              {settings.phone}
            </a>
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <h4 className="font-bold text-white uppercase tracking-wider text-xs">
            Informations &amp; Liens
          </h4>
          <ul className="space-y-2 text-[#F4EDE4]/80">
            <li>
              <Link href="/compte" className="hover:text-[#E76F51]">
                Espace Client &amp; Suivi
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-[#E76F51]">
                Administration Boutique
              </Link>
            </li>
            <li>
              <Link href="/brand" className="hover:text-[#E76F51]">
                Charte &amp; Design System (/brand)
              </Link>
            </li>
            <li>
              <Link href="/cgv" className="hover:text-[#E76F51]">
                Conditions Générales de Vente
              </Link>
            </li>
            <li>
              <Link href="/confidentialite" className="hover:text-[#E76F51]">
                Politique de Confidentialité
              </Link>
            </li>
            <li>
              <Link href="/mentions-legales" className="hover:text-[#E76F51]">
                Mentions Légales &amp; Cookies
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 px-4 text-center text-xs text-[#F4EDE4]/65">
        © {new Date().getFullYear()} {settings.storeName} — Cotonou &amp; Abomey-Calavi, Bénin.
      </div>
    </footer>
  );
}
