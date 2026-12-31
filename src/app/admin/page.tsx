"use client";

import { useEffect, useState } from "react";
import { AdminImageStudio } from "@/components/AdminImageStudio";
import Link from "next/link";
import {
  ShieldCheck,
  Package,
  ShoppingCart,
  Settings,
  LogOut,
  Plus,
  Trash2,
  Upload,
  ArrowLeft,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import {
  formatFCFA,
  type CategoryDTO,
  type OrderDTO,
  type ProductDTO,
  type StoreSettingsDTO,
} from "@/lib/format";
import { secureFetch } from "@/lib/csrf-client";
import { TurnstileWidget } from "@/components/TurnstileWidget";

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const [tab, setTab] = useState<"products" | "orders" | "settings" | "security">("products");
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [auditLogs, setAuditLogs] = useState<
    Array<{
      id: number;
      action: string;
      targetType: string;
      targetId: string;
      createdAt: string;
    }>
  >([]);
  const [adminTotpEnabled, setAdminTotpEnabled] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [needs2fa, setNeeds2fa] = useState(false);
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [enable2faCode, setEnable2faCode] = useState("");
  const [disable2faPass, setDisable2faPass] = useState("");
  const [settings, setSettings] = useState<StoreSettingsDTO | null>(null);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    paidRevenue: 0,
    sebpayConfigured: false,
    sebpayEnv: "sandbox",
  });
  const [toast, setToast] = useState("");

  const [newProd, setNewProd] = useState({
    categoryId: 1,
    name: "",
    description: "",
    priceRetail: "",
    priceWholesale: "",
    minWholesaleQty: "6",
    stock: "25",
    imageUrl: "/images/cat-menage.jpg",
    badge: "",
    isFeatured: false,
  });

  async function loadOverview() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401) {
        setAuthorized(false);
        return;
      }
      const d = await res.json();
      setAuthorized(true);
      setCategories(d.categories || []);
      setProducts(d.products || []);
      setOrders(d.orders || []);
      setAuditLogs(d.auditLogs || []);
      setAdminTotpEnabled(Boolean(d.admin?.totpEnabled));
      setSettings(d.settings || null);
      setStats(d.stats || stats);
      if (d.categories?.length && !newProd.categoryId) {
        setNewProd((p) => ({ ...p, categoryId: d.categories[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    const res = await secureFetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        adminOnly: true,
        turnstileToken,
        totpCode: needs2fa ? totpCode : undefined,
      }),
    });
    const d = await res.json();
    if (d.requires2fa && !d.error) {
      setNeeds2fa(true);
      setTurnstileReset((n) => n + 1);
      return;
    }
    if (!res.ok) {
      if (d.requires2fa) setNeeds2fa(true);
      setAuthError(d.error || "Accès refusé.");
      setTurnstileReset((n) => n + 1);
      return;
    }
    setNeeds2fa(false);
    setTotpCode("");
    await loadOverview();
  }

  async function handleSetup2fa() {
    const res = await secureFetch("/api/auth/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setup" }),
    });
    const d = await res.json();
    if (res.ok) setTotpSetup(d);
  }

  async function handleEnable2fa(e: React.FormEvent) {
    e.preventDefault();
    const res = await secureFetch("/api/auth/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "enable", code: enable2faCode }),
    });
    const d = await res.json();
    if (res.ok) {
      setAdminTotpEnabled(true);
      setTotpSetup(null);
      setEnable2faCode("");
      showToast("Double authentification 2FA activée.");
    } else {
      showToast(d.error || "Code invalide.");
    }
  }

  async function handleDisable2fa(e: React.FormEvent) {
    e.preventDefault();
    const res = await secureFetch("/api/auth/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "disable", password: disable2faPass }),
    });
    const d = await res.json();
    if (res.ok) {
      setAdminTotpEnabled(false);
      setDisable2faPass("");
      showToast("2FA désactivée.");
    } else {
      showToast(d.error || "Mot de passe incorrect.");
    }
  }

  async function handleLogout() {
    await secureFetch("/api/auth/logout", { method: "POST" });
    setAuthorized(false);
  }

  async function handleUploadImage(
    file: File,
    onDone: (url: string) => void
  ) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await secureFetch("/api/admin/upload", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok && d.url) {
      onDone(d.url);
      showToast("Image importée avec succès.");
    } else {
      showToast(d.error || "Erreur d'upload.");
    }
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await secureFetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newProd,
        priceRetail: Number(newProd.priceRetail),
        priceWholesale: Number(newProd.priceWholesale),
        minWholesaleQty: Number(newProd.minWholesaleQty),
        stock: Number(newProd.stock),
        isActive: true,
      }),
    });
    if (res.ok) {
      setNewProd({
        categoryId: categories[0]?.id || 1,
        name: "",
        description: "",
        priceRetail: "",
        priceWholesale: "",
        minWholesaleQty: "6",
        stock: "25",
        imageUrl: "/images/cat-menage.jpg",
        badge: "",
        isFeatured: false,
      });
      showToast("Article ajouté au catalogue.");
      await loadOverview();
    }
  }

  async function handleDeleteProduct(id: number) {
    await secureFetch(`/api/admin/products/${id}`, { method: "DELETE" });
    showToast("Article supprimé.");
    await loadOverview();
  }

  async function handleOrderUpdate(id: number, orderStatus: string) {
    await secureFetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderStatus }),
    });
    showToast("Statut commande mis à jour.");
    await loadOverview();
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    const res = await secureFetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      showToast("Paramètres boutique enregistrés.");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center text-[#462446]">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-white border border-[#462446]/15 p-8 shadow-sm space-y-5">
          <div className="flex items-center gap-3">
            <img
              src="/images/wawa-logo.svg"
              alt="WAWA SHOPPING BENIN"
              className="w-12 h-12 rounded-full border border-[#462446]/15"
            />
            <div>
              <h1 className="font-display text-xl font-bold text-[#462446]">
                Administration WAWA
              </h1>
              <p className="text-xs text-[#5A626A]">
                wawa.shoppingbenin.com/admin
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email administrateur"
              className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
            />
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mot de passe"
              className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
            />
            {needs2fa && (
              <input
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="Code 2FA à 6 chiffres (Authenticator)"
                maxLength={6}
                className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#E73E01] text-sm font-mono tracking-widest"
              />
            )}
            {authError && (
              <p className="text-xs font-bold text-red-600">{authError}</p>
            )}
            <TurnstileWidget
              onToken={setTurnstileToken}
              resetSignal={turnstileReset}
            />
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#462446] hover:bg-[#E73E01] text-white font-bold text-sm cursor-pointer transition-colors"
            >
              Ouvrir le tableau de bord
            </button>
          </form>

          <div className="pt-3 border-t border-[#462446]/10 text-[11px] text-[#5A626A]">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-[#E73E01] font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Retour boutique
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#462446]">
      <header className="bg-[#462446] text-white px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={settings?.storeLogo || "/images/wawa-logo.svg"}
              alt="WAWA"
              className="w-10 h-10 rounded-full bg-white object-cover"
            />
            <div>
              <h1 className="font-display text-lg font-bold">
                Gestion WAWA SHOPPING BENIN
              </h1>
              <p className="text-xs text-[#FAF9F7]/70">
                SebPay Africa ({stats.sebpayEnv}) •{" "}
                {stats.sebpayConfigured ? "Clés actives" : "Mode Démo"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold"
            >
              Voir la boutique
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E73E01] text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Déconnexion
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {toast && (
          <div className="rounded-2xl bg-[#462446] text-white px-4 py-3 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#E73E01]" />
            {toast}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-[#462446]/12 p-5">
            <p className="text-xs text-[#5A626A] font-bold uppercase">
              Articles actifs
            </p>
            <p className="text-2xl font-extrabold mt-1">{stats.totalProducts}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#462446]/12 p-5">
            <p className="text-xs text-[#5A626A] font-bold uppercase">
              Commandes
            </p>
            <p className="text-2xl font-extrabold mt-1">{stats.totalOrders}</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#462446]/12 p-5">
            <p className="text-xs text-[#5A626A] font-bold uppercase">
              Encaissé SebPay
            </p>
            <p className="text-2xl font-extrabold text-[#E73E01] mt-1">
              {formatFCFA(stats.paidRevenue)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "products", label: "Produits & Stock", icon: Package },
            { id: "orders", label: "Commandes SebPay", icon: ShoppingCart },
            { id: "settings", label: "Logo, Boutiques & Tarifs", icon: Settings },
            { id: "security", label: "Sécurité 2FA & Audit", icon: ShieldCheck },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setTab(
                    t.id as "products" | "orders" | "settings" | "security"
                  )
                }
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold cursor-pointer ${
                  tab === t.id
                    ? "bg-[#462446] text-white"
                    : "bg-white text-[#462446] border border-[#462446]/12"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === "products" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddProduct}
              className="lg:col-span-4 rounded-3xl bg-white border border-[#462446]/12 p-5 space-y-3 h-fit"
            >
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#E73E01]" />
                Ajouter un article
              </h2>
              <select
                value={newProd.categoryId}
                onChange={(e) =>
                  setNewProd({ ...newProd, categoryId: Number(e.target.value) })
                }
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                required
                value={newProd.name}
                onChange={(e) =>
                  setNewProd({ ...newProd, name: e.target.value })
                }
                placeholder="Nom du produit *"
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
              />
              <textarea
                rows={2}
                value={newProd.description}
                onChange={(e) =>
                  setNewProd({ ...newProd, description: e.target.value })
                }
                placeholder="Description"
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  value={newProd.priceRetail}
                  onChange={(e) =>
                    setNewProd({ ...newProd, priceRetail: e.target.value })
                  }
                  placeholder="Prix Détail *"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
                />
                <input
                  required
                  type="number"
                  value={newProd.priceWholesale}
                  onChange={(e) =>
                    setNewProd({ ...newProd, priceWholesale: e.target.value })
                  }
                  placeholder="Prix Gros *"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={newProd.minWholesaleQty}
                  onChange={(e) =>
                    setNewProd({ ...newProd, minWholesaleQty: e.target.value })
                  }
                  placeholder="Qté min Gros"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
                />
                <input
                  type="number"
                  value={newProd.stock}
                  onChange={(e) =>
                    setNewProd({ ...newProd, stock: e.target.value })
                  }
                  placeholder="Stock"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
                />
              </div>
              <input
                value={newProd.badge}
                onChange={(e) =>
                  setNewProd({ ...newProd, badge: e.target.value })
                }
                placeholder="Badge (ex: Dès 500 F, Déstockage)"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
              />
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer px-3 py-2 rounded-xl bg-[#FAF9F7] border border-dashed border-[#462446]/30">
                <Upload className="w-4 h-4 text-[#E73E01]" />
                Importer photo produit
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      handleUploadImage(f, (url) =>
                        setNewProd((p) => ({ ...p, imageUrl: url }))
                      );
                    }
                  }}
                />
              </label>
              <AdminImageStudio
                onApplyImage={async (file) => {
                  await handleUploadImage(file, (url) =>
                    setNewProd((p) => ({ ...p, imageUrl: url }))
                  );
                }}
              />
              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#E73E01] hover:bg-[#C83500] text-white font-bold text-sm cursor-pointer"
              >
                Publier l&apos;article
              </button>
            </form>

            <div className="lg:col-span-8 rounded-3xl bg-white border border-[#462446]/12 p-5 space-y-3">
              <h2 className="font-display text-lg font-bold">
                Catalogue ({products.length} articles)
              </h2>
              <div className="space-y-2.5">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl bg-[#FAF9F7]/50 border border-[#462446]/10 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.imageUrl || "/images/cat-menage.jpg"}
                        alt={p.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">{p.name}</p>
                        <p className="text-xs text-[#5A626A]">
                          {p.categoryName} • Détail {formatFCFA(p.priceRetail)}{" "}
                          / Gros {formatFCFA(p.priceWholesale)} (dès{" "}
                          {p.minWholesaleQty}) • Stock: {p.stock}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      className="p-2 rounded-full hover:bg-red-50 text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div className="rounded-3xl bg-white border border-[#462446]/12 p-5 space-y-3">
            <h2 className="font-display text-lg font-bold">
              Commandes récentes
            </h2>
            {orders.length === 0 ? (
              <p className="text-sm text-[#5A626A]">
                Aucune commande pour le moment.
              </p>
            ) : (
              orders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-2xl bg-[#FAF9F7]/50 border border-[#462446]/10 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-sm">
                      {o.orderNumber} — {o.customerName} ({o.customerPhone})
                    </p>
                    <p className="text-xs text-[#5A626A]">
                      {o.city} • {o.deliveryMode} • SebPay:{" "}
                      {o.sebpayOperator || "—"} ({o.paymentStatus})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-sm">
                      {formatFCFA(o.total)}
                    </span>
                    <select
                      value={o.orderStatus}
                      onChange={(e) => handleOrderUpdate(o.id, e.target.value)}
                      className="px-3 py-1.5 rounded-full bg-white border border-[#462446]/20 text-xs font-bold"
                    >
                      {[
                        "NOUVELLE",
                        "CONFIRMEE",
                        "EN_LIVRAISON",
                        "LIVREE",
                        "ANNULEE",
                      ].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "settings" && settings && (
          <form
            onSubmit={handleSaveSettings}
            className="rounded-3xl bg-white border border-[#462446]/12 p-6 space-y-4 max-w-3xl"
          >
            <h2 className="font-display text-xl font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#E73E01]" />
              Logo, Boutiques &amp; Tarifs Livraison
            </h2>

            <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#FAF9F7]/60 border border-[#462446]/12">
              <img
                src={settings.storeLogo || "/images/wawa-logo.svg"}
                alt="Logo"
                className="w-16 h-16 rounded-full bg-white object-cover border border-[#462446]/15"
              />
              <div>
                <p className="text-sm font-bold">Logo de la boutique</p>
                <label className="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-full bg-[#462446] text-white text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Changer le logo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleUploadImage(f, (url) =>
                          setSettings({ ...settings, storeLogo: url })
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={settings.storeName}
                onChange={(e) =>
                  setSettings({ ...settings, storeName: e.target.value })
                }
                placeholder="Nom boutique"
                className="px-3.5 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
              />
              <input
                value={settings.phone}
                onChange={(e) =>
                  setSettings({ ...settings, phone: e.target.value })
                }
                placeholder="Téléphone"
                className="px-3.5 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
              />
            </div>
            <input
              value={settings.tokpaAddress}
              onChange={(e) =>
                setSettings({ ...settings, tokpaAddress: e.target.value })
              }
              placeholder="Adresse Tokpa"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
            />
            <input
              value={settings.calaviAddress}
              onChange={(e) =>
                setSettings({ ...settings, calaviAddress: e.target.value })
              }
              placeholder="Adresse Calavi"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input
                type="number"
                value={settings.cotonouDeliveryFee}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    cotonouDeliveryFee: Number(e.target.value),
                  })
                }
                placeholder="Cotonou FCFA"
                className="px-3 py-2 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
              />
              <input
                type="number"
                value={settings.calaviDeliveryFee}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    calaviDeliveryFee: Number(e.target.value),
                  })
                }
                placeholder="Calavi FCFA"
                className="px-3 py-2 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
              />
              <input
                type="number"
                value={settings.otherCitiesDeliveryFee}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    otherCitiesDeliveryFee: Number(e.target.value),
                  })
                }
                placeholder="Autres villes"
                className="px-3 py-2 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
              />
              <input
                type="number"
                value={settings.freeDeliveryThreshold}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    freeDeliveryThreshold: Number(e.target.value),
                  })
                }
                placeholder="Gratuit dès"
                className="px-3 py-2 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-full bg-[#E73E01] hover:bg-[#C83500] text-white font-bold text-sm cursor-pointer"
            >
              Enregistrer les paramètres
            </button>
          </form>
        )}

        {tab === "security" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-3xl bg-white border border-[#462446]/12 p-6 space-y-4 h-fit">
              <h2 className="font-display text-lg font-bold flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#E73E01]" />
                Double Authentification (2FA TOTP)
              </h2>
              <p className="text-xs text-[#5A626A] leading-relaxed">
                Protégez l&apos;accès administrateur avec un code temporaire à 6
                chiffres (Google Authenticator, Authy ou Microsoft Authenticator).
              </p>

              {adminTotpEnabled ? (
                <form onSubmit={handleDisable2fa} className="space-y-3">
                  <div className="rounded-xl bg-[#2A9D8F]/15 px-3 py-2 text-xs font-bold text-[#462446]">
                    2FA active sur votre compte administrateur
                  </div>
                  <input
                    required
                    type="password"
                    value={disable2faPass}
                    onChange={(e) => setDisable2faPass(e.target.value)}
                    placeholder="Mot de passe actuel pour désactiver"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-full bg-red-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Désactiver la 2FA
                  </button>
                </form>
              ) : totpSetup ? (
                <form onSubmit={handleEnable2fa} className="space-y-3">
                  <div className="rounded-xl bg-[#FAF9F7] p-3 text-xs space-y-1">
                    <p className="font-bold">Clé secrète à saisir dans Authenticator :</p>
                    <p className="font-mono font-bold text-[#E73E01] break-all">
                      {totpSetup.secret}
                    </p>
                  </div>
                  <input
                    required
                    value={enable2faCode}
                    onChange={(e) => setEnable2faCode(e.target.value)}
                    placeholder="Code à 6 chiffres généré"
                    maxLength={6}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/15 text-sm font-mono tracking-widest"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full bg-[#E73E01] text-white text-xs font-bold cursor-pointer"
                  >
                    Confirmer et activer la 2FA
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={handleSetup2fa}
                  className="w-full py-3 rounded-full bg-[#462446] hover:bg-[#E73E01] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Configurer la double authentification 2FA
                </button>
              )}
            </div>

            <div className="lg:col-span-7 rounded-3xl bg-white border border-[#462446]/12 p-6 space-y-3">
              <h2 className="font-display text-lg font-bold">
                Journal d&apos;audit sécurité ({auditLogs.length})
              </h2>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl bg-[#FAF9F7]/50 border border-[#462446]/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#462446]">
                        {log.action}
                      </span>{" "}
                      <span className="text-[#5A626A]">
                        {log.targetType} {log.targetId}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#5A626A] shrink-0">
                      {log.createdAt}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
