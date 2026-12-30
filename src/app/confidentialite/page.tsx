import Link from "next/link";

export default function ConfidentialitePage() {
  return (
    <main className="min-h-screen bg-[#F4EDE4] text-[#264653] py-12 px-4">
      <div className="max-w-3xl mx-auto rounded-3xl bg-white border border-[#264653]/12 p-8 space-y-4">
        <Link href="/" className="text-xs font-bold text-[#E76F51]">
          ← Retour à la boutique
        </Link>
        <h1 className="font-display text-3xl font-bold">
          Politique de Confidentialité
        </h1>
        <p className="text-sm text-[#526A73] leading-relaxed">
          WAWA SHOPPING BENIN protège vos données personnelles (nom, téléphone,
          adresse de livraison) par chiffrement AES-256-GCM en base de données
          et les utilise uniquement pour la préparation, la livraison et le
          paiement SebPay Africa de vos commandes.
        </p>
      </div>
    </main>
  );
}
