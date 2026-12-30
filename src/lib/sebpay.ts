export type SebPayOperator = "mtn-bj" | "moov-bj" | "celtiis-bj" | "coris-bj";

export const SEBPAY_OPERATORS: Array<{
  id: SebPayOperator;
  label: string;
  short: string;
  hint: string;
}> = [
  { id: "mtn-bj", label: "MTN MoMo Bénin", short: "MTN", hint: "01 97 / 01 96 / 01 61..." },
  { id: "moov-bj", label: "Moov Money Bénin", short: "Moov", hint: "01 95 / 01 94 / 01 65..." },
  { id: "celtiis-bj", label: "Celtiis Cash", short: "Celtiis", hint: "01 40 / 01 41..." },
  { id: "coris-bj", label: "Coris Money", short: "Coris", hint: "Compte Coris Money" },
];

export interface SebPayCollectionResult {
  ok: boolean;
  mode: "live" | "sandbox" | "demo";
  reference: string;
  status: "PENDING" | "PAID" | "FAILED";
  message: string;
}

function getBaseUrl(): { url: string; env: "live" | "sandbox" } {
  const env = process.env.SEBPAY_ENV === "live" ? "live" : "sandbox";
  return {
    env,
    url:
      env === "live"
        ? "https://newapi.sebpay.africa/api/v1"
        : "https://api.sandbox.sebpay.bj/api/v1",
  };
}

export function normalizeBeninPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("229")) return digits;
  return `229${digits}`;
}

export async function initiateSebPayCollection(params: {
  amount: number;
  phone: string;
  operator: SebPayOperator;
  externalReference: string;
  callbackUrl: string;
  otpCode?: string;
}): Promise<SebPayCollectionResult> {
  const publicKey = process.env.SEBPAY_PUBLIC_KEY?.trim() || "";
  const secretKey = process.env.SEBPAY_SECRET_KEY?.trim() || "";

  if (!publicKey || !secretKey) {
    return {
      ok: true,
      mode: "demo",
      reference: `SEB-DEMO-${params.externalReference}`,
      status: "PAID",
      message:
        "Mode Démo SebPay actif (aucune clé SEBPAY_PUBLIC_KEY / SEBPAY_SECRET_KEY configurée). Paiement validé pour démonstration.",
    };
  }

  const { env, url } = getBaseUrl();
  const payload: Record<string, unknown> = {
    amount: Math.round(params.amount),
    currency: "XOF",
    phone: normalizeBeninPhone(params.phone),
    operator: params.operator,
    country: "BJ",
    external_reference: params.externalReference,
    callback_url: params.callbackUrl,
  };
  if (params.otpCode) {
    payload.otp_code = params.otpCode;
  }

  try {
    const res = await fetch(`${url}/collections`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Public-Key": publicKey,
        "X-Secret-Key": secretKey,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        mode: env,
        reference: "",
        status: "FAILED",
        message:
          typeof data.message === "string"
            ? data.message
            : `Erreur SebPay (${res.status})`,
      };
    }

    const ref =
      (typeof data.reference === "string" && data.reference) ||
      (typeof data.id === "string" && data.id) ||
      params.externalReference;

    return {
      ok: true,
      mode: env,
      reference: ref,
      status: "PENDING",
      message:
        "Demande de paiement envoyée sur votre téléphone via SebPay. Validez avec votre code PIN Mobile Money.",
    };
  } catch (err) {
    return {
      ok: false,
      mode: env,
      reference: "",
      status: "FAILED",
      message:
        err instanceof Error
          ? `Connexion SebPay impossible : ${err.message}`
          : "Connexion SebPay impossible",
    };
  }
}
