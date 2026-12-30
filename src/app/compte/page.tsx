"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User, LogOut, Package, ArrowLeft, Loader2 } from "lucide-react";
import { formatFCFA, type OrderItemDTO } from "@/lib/format";
import { secureFetch } from "@/lib/csrf-client";
import { TurnstileWidget } from "@/components/TurnstileWidget";

interface UserInfo {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  isWholesaler: boolean;
  totpEnabled?: boolean;
}

interface UserOrder {
  orderNumber: string;
  deliveryMode: string;
  pricingTier: string;
  items: OrderItemDTO[];
  total: number;
  paymentStatus: string;
  sebpayOperator: string;
  orderStatus: string;
  createdAt: string;
}

export default function ComptePage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [mode, setMode] = useState<"login" | "register">("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("Cotonou");
  const [address, setAddress] = useState("");
  const [isWholesaler, setIsWholesaler] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [totpCode, setTotpCode] = useState("");
  const [needs2fa, setNeeds2fa] = useState(false);

  async function loadMe() {
    setLoading(true);
    try {
      const r = await fetch("/api/auth/me");
      const d = await r.json();
      setUser(d.user || null);
      setOrders(d.orders || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMe();
  }, []);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const url =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? {
              email,
              password,
              turnstileToken,
              totpCode: needs2fa ? totpCode : undefined,
            }
          : { fullName, email, phone, password, city, address, isWholesaler, turnstileToken };
      const res = await secureFetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.requires2fa && !data.error) {
        setNeeds2fa(true);
        setTurnstileReset((n) => n + 1);
        return;
      }
      if (!res.ok) {
        if (data.requires2fa) setNeeds2fa(true);
        setError(data.error || "Erreur d'authentification.");
        setTurnstileReset((n) => n + 1);
        return;
      }
      setNeeds2fa(false);
      setTotpCode("");
      await loadMe();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await secureFetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setOrders([]);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4EDE4] flex items-center justify-center text-[#264653]">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4EDE4] text-[#264653] py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#264653] hover:text-[#E76F51]"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour à WAWA SHOPPING BENIN
          </Link>
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#264653]/15 text-xs font-bold text-[#264653] hover:border-[#E76F51] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Déconnexion
            </button>
          )}
        </div>

        {!user ? (
          <div className="max-w-md mx-auto rounded-3xl bg-white border border-[#264653]/12 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-full bg-[#F4EDE4] flex items-center justify-center">
                <User className="w-5 h-5 text-[#E76F51]" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-[#264653]">
                  Espace Client WAWA
                </h1>
                <p className="text-xs text-[#526A73]">
                  Suivi commandes &amp; compte revendeur
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#F4EDE4] mb-5">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`py-2 rounded-full text-xs font-bold cursor-pointer ${
                  mode === "login" ? "bg-[#264653] text-white" : "text-[#526A73]"
                }`}
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`py-2 rounded-full text-xs font-bold cursor-pointer ${
                  mode === "register"
                    ? "bg-[#E76F51] text-white"
                    : "text-[#526A73]"
                }`}
              >
                Créer un compte
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-3">
              {mode === "register" && (
                <>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nom & Prénoms"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4EDE4]/50 border border-[#264653]/15 text-sm"
                  />
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Téléphone Bénin"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4EDE4]/50 border border-[#264653]/15 text-sm"
                  />
                </>
              )}
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4EDE4]/50 border border-[#264653]/15 text-sm"
              />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mot de passe"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4EDE4]/50 border border-[#264653]/15 text-sm"
              />
              {mode === "login" && needs2fa && (
                <input
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="Code 2FA à 6 chiffres"
                  maxLength={6}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4EDE4]/50 border border-[#E76F51] text-sm font-mono tracking-widest"
                />
              )}
              {mode === "register" && (
                <>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ville (Cotonou, Abomey-Calavi...)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4EDE4]/50 border border-[#264653]/15 text-sm"
                  />
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Quartier / Adresse"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4EDE4]/50 border border-[#264653]/15 text-sm"
                  />
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#264653] pt-1">
                    <input
                      type="checkbox"
                      checked={isWholesaler}
                      onChange={(e) => setIsWholesaler(e.target.checked)}
                    />
                    Je suis revendeur / acheteur en gros
                  </label>
                </>
              )}
              {error && (
                <p className="text-xs font-bold text-red-600">{error}</p>
              )}
              <TurnstileWidget
                onToken={setTurnstileToken}
                resetSignal={turnstileReset}
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full bg-[#E76F51] hover:bg-[#D1583A] text-white font-bold text-sm cursor-pointer"
              >
                {submitting
                  ? "Chargement..."
                  : mode === "login"
                  ? "Se connecter"
                  : "Créer mon compte"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-3xl bg-[#264653] text-white p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#E76F51] font-bold">
                  {user.isWholesaler ? "Compte Grossiste" : "Compte Client"}
                </p>
                <h1 className="font-display text-2xl font-bold mt-1">
                  Bonjour, {user.fullName}
                </h1>
                <p className="text-xs text-[#F4EDE4]/75 mt-1">
                  {user.email} • {user.phone} • {user.city}
                </p>
              </div>
              <Link
                href="/"
                className="px-5 py-2.5 rounded-full bg-[#E76F51] text-white text-xs font-bold"
              >
                Nouvelle commande
              </Link>
            </div>

            <div className="rounded-3xl bg-white border border-[#264653]/12 p-6">
              <h2 className="font-display text-xl font-bold text-[#264653] mb-4 flex items-center gap-2">
                <Package className="w-5 h-5 text-[#E76F51]" />
                Mes Commandes ({orders.length})
              </h2>
              {orders.length === 0 ? (
                <p className="text-sm text-[#526A73]">
                  Aucune commande enregistrée sur ce compte pour le moment.
                </p>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => (
                    <div
                      key={o.orderNumber}
                      className="rounded-2xl bg-[#F4EDE4]/50 border border-[#264653]/12 p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-sm text-[#264653]">
                          {o.orderNumber} ({o.pricingTier})
                        </p>
                        <p className="text-xs text-[#526A73]">
                          {o.items.length} article(s), {o.deliveryMode}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-extrabold text-sm text-[#264653]">
                          {formatFCFA(o.total)}
                        </p>
                        <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-[#264653] text-white text-[10px] font-bold">
                          {o.paymentStatus} / {o.orderStatus}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
