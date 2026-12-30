import Link from "next/link";

export default function CgvPage() {
  return (
    <main className="min-h-screen bg-[#F4EDE4] text-[#264653] py-12 px-4">
      <div className="max-w-3xl mx-auto rounded-3xl bg-white border border-[#264653]/12 p-8 space-y-4">
        <Link href="/" className="text-xs font-bold text-[#E76F51]">
          ← Retour à la boutique
        </Link>
        <h1 className="font-display text-3xl font-bold">
          Conditions Générales de Vente
        </h1>
        <p className="text-sm text-[#526A73] leading-relaxed">
          Les présentes conditions régissent les ventes en gros et au détail
          effectuées sur <strong>wawa.shoppingbenin.com</strong> par WAWA
          SHOPPING BENIN (Cotonou Tokpa &amp; Abomey-Calavi). Les prix sont
          indiqués en Francs CFA (FCFA). Le paiement est traité de manière
          sécurisée par SebPay Africa (MTN MoMo, Moov Money, Celtiis Cash,
          Coris Money).
        </p>
      </div>
    </main>
  );
}
