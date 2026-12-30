import Link from "next/link";

export default function BrandPage() {
  const swatches = [
    { name: "Terracotta / Corail WAWA", hex: "#E76F51", role: "Actions principales, badges tarif gros, accents" },
    { name: "Sable Chaud", hex: "#F4EDE4", role: "Fond de page éditorial, respiration visuelle" },
    { name: "Bleu Pétrole Profond", hex: "#264653", role: "Titres, barre d'annonce, pied de page, contraste fort" },
  ];

  return (
    <div className="min-h-screen bg-[#F4EDE4] text-[#264653] py-12 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-10">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#E76F51]">
              Design System Officiel
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1">
              WAWA SHOPPING BENIN — Brand Standard
            </h1>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-full bg-[#264653] text-white text-xs font-bold"
          >
            Boutique
          </Link>
        </div>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {swatches.map((s) => (
            <div
              key={s.hex}
              className="rounded-3xl bg-white border border-[#264653]/12 overflow-hidden"
            >
              <div className="h-28" style={{ backgroundColor: s.hex }} />
              <div className="p-4">
                <p className="font-bold text-sm">{s.name}</p>
                <p className="font-mono text-xs text-[#E76F51] font-bold mt-0.5">
                  {s.hex}
                </p>
                <p className="text-xs text-[#526A73] mt-1.5">{s.role}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-3xl bg-white border border-[#264653]/12 p-6 space-y-3">
          <h2 className="font-display text-2xl font-bold">
            Identité &amp; Typographie
          </h2>
          <p className="text-sm text-[#526A73]">
            Titres éditoriaux en <strong>Fraunces</strong> + interface claire en{" "}
            <strong>Plus Jakarta Sans</strong>. Logo fidèle à l&apos;avatar
            TikTok <code>@wawa_shopping_benin</code>.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <img
              src="/images/wawa-logo.svg"
              alt="Logo WAWA"
              className="w-16 h-16 rounded-full border border-[#264653]/15"
            />
            <span className="px-5 py-2.5 rounded-full bg-[#E76F51] text-white text-sm font-bold">
              Action Principale
            </span>
            <span className="px-5 py-2.5 rounded-full bg-[#264653] text-white text-sm font-bold">
              Action Secondaire
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
