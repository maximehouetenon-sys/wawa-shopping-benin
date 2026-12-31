"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  CheckCircle2,
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  MapPin,
  Clock,
  ShieldCheck,
  Search,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { ScrollReveal } from "./ScrollReveal";
import { secureFetch } from "@/lib/csrf-client";
import {
  formatFCFA,
  type CategoryDTO,
  type ProductDTO,
  type StoreSettingsDTO,
} from "@/lib/format";

interface CartLine {
  product: ProductDTO;
  qty: number;
}

export function StorefrontClient({
  settings,
  categories,
  products,
}: {
  settings: StoreSettingsDTO;
  categories: CategoryDTO[];
  products: ProductDTO[];
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [pricingMode, setPricingMode] = useState<"DETAIL" | "GROS">("DETAIL");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [city, setCity] = useState("Cotonou");
  const [address, setAddress] = useState("");
  const [deliveryMode, setDeliveryMode] = useState<
    "LIVRAISON" | "RETRAIT_TOKPA" | "RETRAIT_CALAVI"
  >("LIVRAISON");
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState("");

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const catOk =
        selectedCategory === "ALL" || p.categorySlug === selectedCategory;
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.categoryName || "").toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [products, selectedCategory, searchQuery]);

  function addToCart(product: ProductDTO, qtyToAdd?: number) {
    const defaultQty =
      qtyToAdd ?? (pricingMode === "GROS" ? product.minWholesaleQty : 1);
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        return prev.map((l) =>
          l.product.id === product.id
            ? { ...l, qty: Math.min(product.stock, l.qty + defaultQty) }
            : l
        );
      }
      return [...prev, { product, qty: Math.min(product.stock, defaultQty) }];
    });
    setCartOpen(true);
  }

  function updateQty(productId: number, delta: number) {
    setCart((prev) =>
      prev
        .map((l) =>
          l.product.id === productId
            ? { ...l, qty: Math.min(l.product.stock, l.qty + delta) }
            : l
        )
        .filter((l) => l.qty > 0)
    );
  }

  const cartSummary = useMemo(() => {
    let subtotal = 0;
    let retailTotal = 0;
    let totalCount = 0;

    for (const line of cart) {
      const isGros = line.qty >= line.product.minWholesaleQty;
      const unit = isGros
        ? line.product.priceWholesale
        : line.product.priceRetail;
      subtotal += unit * line.qty;
      retailTotal += line.product.priceRetail * line.qty;
      totalCount += line.qty;
    }

    let deliveryFee = 0;
    if (deliveryMode === "LIVRAISON" && subtotal > 0) {
      if (
        settings.freeDeliveryThreshold > 0 &&
        subtotal >= settings.freeDeliveryThreshold
      ) {
        deliveryFee = 0;
      } else {
        const c = city.toLowerCase();
        if (c.includes("cotonou")) deliveryFee = settings.cotonouDeliveryFee;
        else if (c.includes("calavi")) deliveryFee = settings.calaviDeliveryFee;
        else deliveryFee = settings.otherCitiesDeliveryFee;
      }
    }

    return {
      subtotal,
      savings: Math.max(0, retailTotal - subtotal),
      deliveryFee,
      total: subtotal + deliveryFee,
      totalCount,
    };
  }, [cart, deliveryMode, city, settings]);

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setOrderError("");
    try {
      const res = await secureFetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          city,
          address,
          deliveryMode,
          items: cart.map((l) => ({ productId: l.product.id, qty: l.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderError(data.error || "Erreur lors de la commande.");
        setSubmitting(false);
        return;
      }
      setCart([]);
      setCartOpen(false);
      router.push(`/paiement/${data.orderNumber}`);
    } catch {
      setOrderError("Connexion impossible. Réessayez.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#462446]">
      <Navbar
        storeName={settings.storeName}
        logoUrl={settings.storeLogo}
        cartCount={cartSummary.totalCount}
        onOpenCart={() => setCartOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {/* Mobile search */}
      <div className="md:hidden px-4 pt-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#5A626A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un article..."
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-[#462446]/15 text-sm"
          />
        </div>
      </div>

      {/* Editorial Hero — First screen explains product & Gros/Détail immediately */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#462446]/15 text-xs font-bold text-[#462446]">
              <span className="w-2 h-2 rounded-full bg-[#E73E01]" />
              Tokpa et Abomey-Calavi, {settings.hoursNote}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#462446] leading-[1.08]">
              Tout pour la maison, le commerce et les fêtes{" "}
              <span className="text-[#E73E01]">en Gros et Détail.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#5A626A] max-w-2xl leading-relaxed">
              Articles de ménage, électroménager, pagnes dès 500 FCFA, sacs
              d&apos;école, emballages, jouets et déstockages. Commandez en ligne
              et réglez instantanément par{" "}
              <strong className="text-[#462446]">SebPay Africa</strong> (MTN,
              Moov, Celtiis, Coris).
            </p>

            {/* Interactive Pricing Mode Switcher */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex p-1 rounded-full bg-white border border-[#462446]/15 shadow-xs">
                <button
                  type="button"
                  onClick={() => setPricingMode("DETAIL")}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    pricingMode === "DETAIL"
                      ? "bg-[#462446] text-white"
                      : "text-[#5A626A] hover:text-[#462446]"
                  }`}
                >
                  Achat Détail (Unité)
                </button>
                <button
                  type="button"
                  onClick={() => setPricingMode("GROS")}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    pricingMode === "GROS"
                      ? "bg-[#E73E01] text-white"
                      : "text-[#5A626A] hover:text-[#462446]"
                  }`}
                >
                  Tarif Grossiste (Lots)
                </button>
              </div>

              <a
                href="#catalogue"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E73E01] hover:bg-[#C83500] text-white text-sm font-bold shadow-sm transition-colors"
              >
                Voir le catalogue
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg">
              <div className="rounded-2xl bg-white/80 border border-[#462446]/12 p-3">
                <p className="text-lg sm:text-xl font-extrabold text-[#462446]">
                  500 F
                </p>
                <p className="text-[11px] text-[#5A626A] font-medium">
                  Pagnes &amp; petits prix
                </p>
              </div>
              <div className="rounded-2xl bg-white/80 border border-[#462446]/12 p-3">
                <p className="text-lg sm:text-xl font-extrabold text-[#E73E01]">
                  2 Boutiques
                </p>
                <p className="text-[11px] text-[#5A626A] font-medium">
                  Tokpa &amp; Calavi
                </p>
              </div>
              <div className="rounded-2xl bg-white/80 border border-[#462446]/12 p-3">
                <p className="text-lg sm:text-xl font-extrabold text-[#462446]">
                  7j / 7
                </p>
                <p className="text-[11px] text-[#5A626A] font-medium">
                  Ouvert le dimanche
                </p>
              </div>
            </div>
          </div>

          {/* Visual Proof Card: Real TikTok Brand + Gros/Détail Comparison */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-[#462446] text-[#FAF9F7] p-5 sm:p-6 shadow-xl border border-[#462446]">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={settings.storeLogo || "/images/wawa-logo.svg"}
                    alt={settings.storeName}
                    className="w-11 h-11 rounded-full bg-white object-cover border-2 border-[#E73E01]"
                  />
                  <div>
                    <p className="font-bold text-sm text-white">
                      {settings.storeName}
                    </p>
                    <p className="text-xs text-[#FAF9F7]/70">
                      @wawa_shopping_benin | 402K abonnés
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#E73E01] text-white text-[11px] font-bold">
                  Arrivage Direct
                </span>
              </div>

              <div className="rounded-2xl overflow-hidden bg-[#FAF9F7] mb-4 aspect-[16/10]">
                <img
                  src="/images/hero-showcase.jpg"
                  alt="Sélection WAWA SHOPPING BENIN"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#FAF9F7]/80">
                    Exemple : Batterie 5 Marmites Inox
                  </span>
                  <span className="font-bold text-white">
                    {pricingMode === "GROS"
                      ? "18 500 FCFA / lot (dès 4)"
                      : "22 500 FCFA / unité"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#FAF9F7]/80">Paiement Mobile Money</span>
                  <span className="font-bold text-[#E73E01]">
                    SebPay Africa, Instantané
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-10">
        <ScrollReveal>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-bold text-[#462446]">
            Rayons &amp; Univers
          </h2>
          {selectedCategory !== "ALL" && (
            <button
              type="button"
              onClick={() => setSelectedCategory("ALL")}
              className="text-xs font-bold text-[#E73E01] hover:underline cursor-pointer"
            >
              Tout afficher
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setSelectedCategory(active ? "ALL" : cat.slug)
                }
                className={`group text-left rounded-2xl p-2.5 border transition-all cursor-pointer ${
                  active
                    ? "bg-[#462446] text-white border-[#462446] shadow-md"
                    : "bg-white text-[#462446] border-[#462446]/12 hover:border-[#E73E01]"
                }`}
              >
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#FAF9F7] mb-2">
                  <img
                    src={cat.imageUrl || "/images/cat-menage.jpg"}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <p className="text-xs font-bold leading-snug line-clamp-2">
                  {cat.name}
                </p>
                <p
                  className={`text-[10px] mt-0.5 ${
                    active ? "text-[#FAF9F7]/75" : "text-[#5A626A]"
                  }`}
                >
                  {cat.productCount ?? 0} articles
                </p>
              </button>
            );
          })}
        </div>
        </ScrollReveal>
      </section>

      {/* Product Catalog */}
      <section
        id="catalogue"
        className="max-w-7xl mx-auto w-full px-4 sm:px-6 pb-14"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#E73E01]">
              Catalogue en direct
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#462446]">
              {selectedCategory === "ALL"
                ? "Tous les articles disponibles"
                : categories.find((c) => c.slug === selectedCategory)?.name ||
                  "Articles"}
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#5A626A] font-medium">Affichage :</span>
            <button
              type="button"
              onClick={() =>
                setPricingMode(pricingMode === "DETAIL" ? "GROS" : "DETAIL")
              }
              className="px-3.5 py-2 rounded-full bg-white border border-[#462446]/15 font-bold text-[#462446] hover:border-[#E73E01] cursor-pointer"
            >
              {pricingMode === "GROS"
                ? "Mode Grossiste actif (cliquez pour Détail)"
                : "Mode Détail actif (cliquez pour Gros)"}
            </button>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="rounded-3xl bg-white border border-[#462446]/12 p-10 text-center">
            <p className="font-bold text-[#462446] mb-1">
              Aucun article ne correspond à votre recherche.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("ALL");
              }}
              className="mt-3 px-4 py-2 rounded-full bg-[#E73E01] text-white text-xs font-bold cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredProducts.map((product) => {
              const displayPrice =
                pricingMode === "GROS"
                  ? product.priceWholesale
                  : product.priceRetail;
              return (
                <article
                  key={product.id}
                  className="rounded-3xl bg-white border border-[#462446]/12 overflow-hidden flex flex-col hover:shadow-lg transition-shadow"
                >
                  <div className="relative aspect-[4/3] bg-[#FAF9F7] overflow-hidden">
                    <img
                      src={product.imageUrl || "/images/cat-menage.jpg"}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {product.badge && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#462446] text-white text-[11px] font-bold">
                        {product.badge}
                      </span>
                    )}
                    <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/90 text-[#462446] text-[10px] font-bold border border-[#462446]/10">
                      Stock: {product.stock}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#E73E01]">
                        {product.categoryName}
                      </p>
                      <h3 className="font-bold text-base text-[#462446] mt-0.5 leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-xs text-[#5A626A] mt-1.5 line-clamp-2">
                        {product.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#462446]/10 space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <p className="text-lg font-extrabold text-[#462446]">
                            {formatFCFA(displayPrice)}
                          </p>
                          <p className="text-[11px] text-[#5A626A]">
                            {pricingMode === "GROS"
                              ? `Dès ${product.minWholesaleQty} pcs (Détail : ${formatFCFA(product.priceRetail)})`
                              : `Gros : ${formatFCFA(product.priceWholesale)} dès ${product.minWholesaleQty} pcs`}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={product.stock <= 0}
                        onClick={() => addToCart(product)}
                        className="w-full py-2.5 px-4 rounded-full bg-[#462446] hover:bg-[#E73E01] disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {pricingMode === "GROS"
                          ? `Ajouter lot (${product.minWholesaleQty})`
                          : "Ajouter au panier"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Two Boutiques + SebPay Guarantee */}
      <section className="bg-[#462446] text-[#FAF9F7] py-14 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-3xl bg-white/8 border border-white/12 p-6">
            <div className="w-10 h-10 rounded-2xl bg-[#E73E01] text-white flex items-center justify-center mb-4">
              <Store className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-bold text-white mb-2">
              Boutique Cotonou (Tokpa)
            </h3>
            <p className="text-sm text-[#FAF9F7]/80 leading-relaxed mb-3">
              {settings.tokpaAddress}
            </p>
            <p className="text-xs font-bold text-[#E73E01] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {settings.hoursNote}
            </p>
          </div>

          <div className="rounded-3xl bg-white/8 border border-white/12 p-6">
            <div className="w-10 h-10 rounded-2xl bg-[#E73E01] text-white flex items-center justify-center mb-4">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-bold text-white mb-2">
              Boutique Abomey-Calavi
            </h3>
            <p className="text-sm text-[#FAF9F7]/80 leading-relaxed mb-3">
              {settings.calaviAddress}
            </p>
            <p className="text-xs font-bold text-[#E73E01] flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" /> Retrait gratuit en boutique ou
              livraison express
            </p>
          </div>

          <div className="rounded-3xl bg-[#E73E01] text-white p-6">
            <div className="w-10 h-10 rounded-2xl bg-[#462446] text-white flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-bold mb-2">
              Paiement Direct SebPay Africa
            </h3>
            <p className="text-sm text-white/90 leading-relaxed mb-3">
              Réglez directement votre commande en FCFA via MTN MoMo, Moov
              Money, Celtiis Cash ou Coris Money sans intermédiaire.
            </p>
            <p className="text-xs font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Prix gros appliqué
              automatiquement au panier
            </p>
          </div>
        </div>
      </section>

      <Footer settings={settings} />

      {/* Slide-over Cart & Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#FAF9F7] h-full flex flex-col shadow-2xl border-l border-[#462446]/15">
            <div className="p-5 bg-[#462446] text-white flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold">
                  Votre Panier WAWA
                </h3>
                <p className="text-xs text-[#FAF9F7]/75">
                  {cartSummary.totalCount} article(s) • Prix Gros automatique
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-2 rounded-full hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {cart.length === 0 ? (
                <p className="text-sm text-[#5A626A] text-center py-10">
                  Votre panier est vide. Ajoutez des articles depuis le
                  catalogue.
                </p>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.map((line) => {
                      const isGros =
                        line.qty >= line.product.minWholesaleQty;
                      const unit = isGros
                        ? line.product.priceWholesale
                        : line.product.priceRetail;
                      return (
                        <div
                          key={line.product.id}
                          className="rounded-2xl bg-white p-3.5 border border-[#462446]/12 flex gap-3"
                        >
                          <img
                            src={
                              line.product.imageUrl || "/images/cat-menage.jpg"
                            }
                            alt={line.product.name}
                            className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#FAF9F7]"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-bold text-[#462446] truncate">
                                {line.product.name}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQty(line.product.id, -line.qty)
                                }
                                className="text-[#5A626A] hover:text-[#E73E01] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            <p className="text-xs text-[#5A626A] mt-0.5">
                              {formatFCFA(unit)}{" "}
                              {isGros && (
                                <span className="ml-1 px-1.5 py-0.5 rounded bg-[#E73E01]/15 text-[#E73E01] font-bold text-[10px]">
                                  TARIF GROS
                                </span>
                              )}
                            </p>
                            <div className="flex items-center justify-between mt-2">
                              <div className="inline-flex items-center gap-2 bg-[#FAF9F7] rounded-full px-2 py-1">
                                <button
                                  type="button"
                                  onClick={() => updateQty(line.product.id, -1)}
                                  className="p-0.5 cursor-pointer"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-xs font-bold min-w-[20px] text-center">
                                  {line.qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQty(line.product.id, 1)}
                                  className="p-0.5 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <span className="text-sm font-extrabold text-[#462446]">
                                {formatFCFA(unit * line.qty)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {cartSummary.savings > 0 && (
                    <div className="rounded-2xl bg-[#E73E01]/12 border border-[#E73E01]/30 px-4 py-2.5 text-xs font-bold text-[#C83500] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      Vous économisez {formatFCFA(cartSummary.savings)} grâce au
                      tarif gros !
                    </div>
                  )}

                  <form onSubmit={submitOrder} className="space-y-3 pt-2">
                    <h4 className="font-bold text-sm text-[#462446]">
                      Livraison ou Retrait Boutique
                    </h4>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      {[
                        { id: "LIVRAISON", label: "Livraison" },
                        { id: "RETRAIT_TOKPA", label: "Retrait Tokpa" },
                        { id: "RETRAIT_CALAVI", label: "Retrait Calavi" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setDeliveryMode(
                              opt.id as
                                | "LIVRAISON"
                                | "RETRAIT_TOKPA"
                                | "RETRAIT_CALAVI"
                            )
                          }
                          className={`py-2 px-2 rounded-xl font-bold border cursor-pointer ${
                            deliveryMode === opt.id
                              ? "bg-[#462446] text-white border-[#462446]"
                              : "bg-white text-[#462446] border-[#462446]/15"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <input
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nom & Prénoms *"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#462446]/15 text-sm"
                    />
                    <input
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Téléphone Bénin (ex: 01 97 00 00 00) *"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#462446]/15 text-sm"
                    />
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Email (optionnel)"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#462446]/15 text-sm"
                    />
                    {deliveryMode === "LIVRAISON" && (
                      <>
                        <select
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#462446]/15 text-sm"
                        >
                          <option value="Cotonou">
                            Cotonou ({formatFCFA(settings.cotonouDeliveryFee)})
                          </option>
                          <option value="Abomey-Calavi">
                            Abomey-Calavi (
                            {formatFCFA(settings.calaviDeliveryFee)})
                          </option>
                          <option value="Porto-Novo">
                            Porto-Novo / Autre ville (
                            {formatFCFA(settings.otherCitiesDeliveryFee)})
                          </option>
                        </select>
                        <input
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Quartier / Repère de livraison *"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#462446]/15 text-sm"
                        />
                      </>
                    )}

                    {orderError && (
                      <p className="text-xs font-bold text-red-600">
                        {orderError}
                      </p>
                    )}

                    <div className="rounded-2xl bg-white p-4 border border-[#462446]/12 space-y-1.5 text-sm">
                      <div className="flex justify-between text-[#5A626A]">
                        <span>Sous-total</span>
                        <span>{formatFCFA(cartSummary.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-[#5A626A]">
                        <span>Livraison</span>
                        <span>
                          {cartSummary.deliveryFee === 0
                            ? "Gratuit"
                            : formatFCFA(cartSummary.deliveryFee)}
                        </span>
                      </div>
                      <div className="flex justify-between font-extrabold text-base text-[#462446] pt-1.5 border-t border-[#462446]/10">
                        <span>Total à payer</span>
                        <span>{formatFCFA(cartSummary.total)}</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 rounded-full bg-[#E73E01] hover:bg-[#C83500] text-white font-bold text-sm shadow-md transition-colors cursor-pointer"
                    >
                      {submitting
                        ? "Création de la commande..."
                        : "Payer avec SebPay Africa"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
