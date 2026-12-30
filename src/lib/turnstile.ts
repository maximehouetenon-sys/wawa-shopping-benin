export function getClientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp: string
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim() || "";
  if (!secret) {
    // Non configuré : autoriser pour ne pas bloquer avant ajout des clés en prod
    return { ok: true };
  }

  if (!token || !token.trim()) {
    return {
      ok: false,
      error: "Veuillez valider la vérification de sécurité Cloudflare.",
    };
  }

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token.trim());
    if (remoteIp && remoteIp !== "local") {
      form.set("remoteip", remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      }
    );

    const data = (await res.json().catch(() => ({}))) as {
      success?: boolean;
    };
    if (!data.success) {
      return {
        ok: false,
        error: "Vérification Cloudflare expirée ou invalide. Réessayez.",
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Impossible de joindre Cloudflare Turnstile.",
    };
  }
}
