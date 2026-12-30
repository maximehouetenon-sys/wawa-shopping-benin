import Link from "next/link";

export default function MentionsLegalesPage() {
  return (
    <main className="min-h-screen bg-[#F4EDE4] text-[#264653] py-12 px-4">
      <div className="max-w-3xl mx-auto rounded-3xl bg-white border border-[#264653]/12 p-8 space-y-4">
        <Link href="/" className="text-xs font-bold text-[#E76F51]">
          ← Retour à la boutique
        </Link>
        <h1 className="font-display text-3xl font-bold">Mentions Légales</h1>
        <p className="text-sm text-[#526A73] leading-relaxed">
          <strong>Éditeur :</strong> WAWA SHOPPING BENIN — Cotonou (Tokpa,
          carrefour Adjahagon face BOA) &amp; Abomey-Calavi (100 m avant le
          carrefour cimetière Somè). Téléphone : +229 01 69 07 67 21.
        </p>
      </div>
    </main>
  );
}
