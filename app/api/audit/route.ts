import { auditHtml } from "@/lib/seo-html-parser";
import { readPage } from "@/lib/page";
import { z } from "zod";
const input = z.union([
  z.strictObject({ url: z.string().trim().min(4).max(500) }),
  z.strictObject({ html: z.string().trim().min(12).max(1500000) }),
]);
export async function POST(req: Request) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 403 });
  const data = input.safeParse(await req.json().catch(() => null));
  if (!data.success) return new Response(null, { status: 400 });
  try {
    const page =
      "url" in data.data
        ? await readPage(data.data.url, AbortSignal.timeout(9500))
        : { html: data.data.html, url: "", robots: "" };
    const results = auditHtml(page.html);
    if (/\b(noindex|none)\b/i.test(page.robots))
      results[0] = {
        check: "robots",
        status: "issue",
        reason: "blocked",
        evidence: [page.robots],
      };
    return Response.json(
      {
        url: page.url,
        results: results.map((x) => ({
          ...x,
          evidence: x.evidence?.slice(0, 2).map((t) => t.slice(0, 140)),
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return new Response(null, { status: 422 });
  }
}
