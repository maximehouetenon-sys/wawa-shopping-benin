import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { CookieBanner } from "@/components/CookieBanner";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://wawa.shoppingbenin.com"),
  title: "WAWA SHOPPING BENIN | Gros et Détail à Cotonou et Abomey-Calavi",
  description:
    "Articles de ménage, électroménager, pagnes dès 500 FCFA, sacs d'école, emballages, jouets et déstockage au Bénin. Paiement sécurisé SebPay Africa.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${plusJakarta.variable} ${fraunces.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#F4EDE4] text-[#264653]">
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
