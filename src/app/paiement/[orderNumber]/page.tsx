"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Smartphone,
  CheckCircle2,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { formatFCFA, type OrderItemDTO } from "@/lib/format";
import { secureFetch } from "@/lib/csrf-client";
import { SEBPAY_OPERATORS, type SebPayOperator } from "@/lib/sebpay";

interface OrderDetail {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  deliveryMode: string;
  items: OrderItemDTO[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentStatus: string;
  sebpayRef: string;
  sebpayOperator: string;
}

export default function SebPayCheckoutPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [operator, setOperator] = useState<SebPayOperator>("mtn-bj");
  const [phone, setPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [paying, setPaying] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    fetch(`/api/orders/${orderNumber}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.order) {
          setOrder(d.order);
          setPhone(d.order.customerPhone || "");
        }
      })
      .finally(() => setLoading(false));
  }, [orderNumber]);

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    setPaying(true);
    setFeedback(null);
    try {
      const res = await secureFetch("/api/payments/sebpay/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, phone, operator, otpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: data.error || "Échec d'initiation SebPay.",
        });
      } else {
        setFeedback({ type: "ok", text: data.message });
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                paymentStatus: data.status === "PAID" ? "PAYE" : "EN_ATTENTE",
                sebpayRef: data.reference || prev.sebpayRef,
                sebpayOperator: operator,
              }
            : prev
        );
      }
    } catch {
      setFeedback({ type: "err", text: "Erreur réseau." });
    } finally {
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4EDE4] flex items-center justify-center text-[#264653]">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#F4EDE4] flex flex-col items-center justify-center p-6 text-center">
        <p className="font-bold text-lg text-[#264653] mb-3">
          Commande introuvable
        </p>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-full bg-[#E76F51] text-white text-sm font-bold"
        >
          Retour à la boutique
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4EDE4] text-[#264653] py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#264653] hover:text-[#E76F51]"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour à WAWA SHOPPING BENIN
        </Link>

        <div className="rounded-3xl bg-white border border-[#264653]/12 shadow-sm overflow-hidden">
          <div className="bg-[#264653] text-white p-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#E76F51] font-bold">
                Paiement sécurisé SebPay Africa
              </p>
              <h1 className="font-display text-2xl font-bold mt-1">
                Commande {order.orderNumber}
              </h1>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#F4EDE4]/70">Total</p>
              <p className="text-xl font-extrabold text-white">
                {formatFCFA(order.total)}
              </p>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {order.paymentStatus === "PAYE" ? (
              <div className="rounded-2xl bg-[#2A9D8F]/12 border border-[#2A9D8F]/30 p-5 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-[#2A9D8F] mx-auto" />
                <h2 className="font-display text-xl font-bold text-[#264653]">
                  Paiement confirmé via SebPay !
                </h2>
                <p className="text-sm text-[#526A73]">
                  Référence SebPay : <strong>{order.sebpayRef}</strong>
                </p>
                <p className="text-xs text-[#526A73]">
                  Merci {order.customerName}. Votre commande est en cours de
                  préparation ({order.deliveryMode}).
                </p>
              </div>
            ) : (
              <form onSubmit={handlePay} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#526A73] mb-2">
                    1. Choisissez votre opérateur Mobile Money (Bénin)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {SEBPAY_OPERATORS.map((op) => (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setOperator(op.id)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                          operator === op.id
                            ? "bg-[#264653] text-white border-[#264653]"
                            : "bg-[#F4EDE4]/60 text-[#264653] border-[#264653]/15 hover:border-[#E76F51]"
                        }`}
                      >
                        <p className="font-bold text-sm">{op.short}</p>
                        <p
                          className={`text-[10px] mt-0.5 ${
                            operator === op.id
                              ? "text-[#F4EDE4]/75"
                              : "text-[#526A73]"
                          }`}
                        >
                          {op.label}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#526A73] mb-1.5">
                    2. Numéro Mobile Money à débiter
                  </label>
                  <div className="relative">
                    <Smartphone className="w-4 h-4 text-[#526A73] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Ex: 0197000000"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#F4EDE4]/50 border border-[#264653]/20 text-sm font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#526A73] mb-1.5">
                    Code OTP (optionnel selon opérateur)
                  </label>
                  <input
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Laissez vide si non requis"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#F4EDE4]/50 border border-[#264653]/20 text-sm"
                  />
                </div>

                {feedback && (
                  <div
                    className={`rounded-xl p-3 text-xs font-semibold ${
                      feedback.type === "ok"
                        ? "bg-[#2A9D8F]/15 text-[#264653]"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={paying}
                  className="w-full py-3.5 rounded-full bg-[#E76F51] hover:bg-[#D1583A] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {paying
                    ? "Connexion à SebPay Africa..."
                    : `Payer ${formatFCFA(order.total)} via SebPay`}
                </button>
              </form>
            )}

            <div className="border-t border-[#264653]/10 pt-4 space-y-2 text-xs text-[#526A73]">
              <p className="font-bold text-[#264653]">Récapitulatif articles</p>
              {order.items.map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {it.qty}× {it.name} ({it.tier})
                  </span>
                  <span className="font-semibold text-[#264653]">
                    {formatFCFA(it.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
