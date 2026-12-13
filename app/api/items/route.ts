import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { report } from "@/lib/model";
const key = "growth-map-session";
async function handle(req: NextRequest) {
  const raw = req.cookies.get(key)?.value || "";
  const token = /^[a-f0-9]{64}$/.test(raw)
    ? raw
    : randomBytes(32).toString("hex");
  const owner = createHash("sha256").update(token).digest("hex");
  try {
    if (req.method === "POST") {
      if (
        req.headers.get("content-type") !== "application/json" ||
        req.headers.get("sec-fetch-site") === "cross-site" ||
        raw !== token
      )
        return new Response(null, { status: 403 });
      const payload = report.safeParse(await req.json().catch(() => null));
      if (!payload.success) return new Response(null, { status: 400 });
      await db.report.create({ data: { owner, data: payload.data } });
    }
    const items = await db.report.findMany({
      where: { owner },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    const res = NextResponse.json(
      items.map((x) => ({ ...(x.data as object), date: x.createdAt })),
      { headers: { "Cache-Control": "private,no-store" } },
    );
    if (raw !== token)
      res.cookies.set(key, token, {
        path: process.env.NEXT_PUBLIC_BASE_PATH || "/",
        sameSite: "lax",
        httpOnly: true,
        secure: req.headers.get("x-forwarded-proto") === "https",
        maxAge: 2592000,
      });
    return res;
  } catch {
    return new Response(null, { status: 503 });
  }
}
export { handle as GET, handle as POST };
