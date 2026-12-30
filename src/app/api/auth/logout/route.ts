import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { verifyCsrfRequest } from "@/lib/csrf";

export async function POST(req: Request) {
  if (!(await verifyCsrfRequest(req))) {
    return NextResponse.json({ error: "Requête non autorisée." }, { status: 403 });
  }
  await destroySession();
  return NextResponse.json({ ok: true });
}
