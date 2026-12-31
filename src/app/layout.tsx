import type { Metadata } from "next";
import "./globals.css";
import { CookieBanner } from "@/components/CookieBanner";

export const metadata: Metadata = {
  metadataBase: new URL("https://wawa.shoppingbenin.com"),
  title: "WAWA SHOPPING BENIN | Gros et Détail à Cotonou et Abomey-Calavi",
  description:
    "Commandez en ligne sans attendre en boutique : articles de ménage, électroménager, pagnes dès 500 FCFA, sacs d'école et déstockage. Retrait Tokpa / Calavi ou livraison, paiement SebPay Africa.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#462446]">
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
