import { useState } from "react";
import { Search, CheckCircle2, CircleAlert } from "lucide-react";
import type { AuditFinding } from "@/lib/seo-audit";
export type Result = { url: string; results: AuditFinding[] };
export function suggestion(f: AuditFinding, en: boolean) {
  const fixes = {
    robots: [
      "Проверьте запрет индексации. Снимите его, если страница должна быть в поиске.",
      "Review indexing restrictions before allowing search engines in.",
    ],
    title: [
      "Сформулируйте один title с услугой и её отличием.",
      "Write a unique title with the service and its differentiator.",
    ],
    description: [
      "Добавьте одно описание с выгодой и следующим шагом.",
      "Write one description with a benefit and next step.",
    ],
    canonical: [
      "Проверьте основной адрес страницы в rel=canonical.",
      "Review the primary URL in rel=canonical.",
    ],
    heading: [
      "Уточните основной заголовок H1 и согласуйте его с предложением.",
      "Align the main H1 heading with your offer.",
    ],
    images: [
      "Добавьте alt к изображениям. Для декора оставьте alt пустым.",
      "Add alt attributes, leaving decorative image descriptions empty.",
    ],
    language: [
      "Укажите язык страницы в атрибуте lang.",
      "Set the document language with lang.",
    ],
  };
  return fixes[f.check][en ? 1 : 0];
}
export default function Audit({
  en,
  result,
  update,
}: {
  en: boolean;
  result: Result | null;
  update: (r: Result | null) => void;
}) {
  const [manual, toggle] = useState(false),
    [url, setUrl] = useState(""),
    [html, setHtml] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(false);
  const t = (ru: string, eng: string) => (en ? eng : ru);
  async function run(sample = false) {
    wait(true);
    fail(false);
    update(null);
    try {
      const payload = sample
        ? {
            html: '<html lang="ru"><head><title>Studio</title><meta name="robots" content="noindex"></head><body><h1>Studio</h1><img src="shop.jpg"></body></html>',
          }
        : manual
          ? { html }
          : { url };
      const r = await fetch(
        (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/audit",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(14000),
        },
      );
      if (!r.ok) throw Error();
      const data = await r.json();
      update({
        ...data,
        url: sample ? t("Учебная страница", "Sample page") : data.url || "HTML",
      });
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="box audit">
      <h2>
        {t(
          "Что мешает поиску увидеть сайт?",
          "Can search engines read your site?",
        )}
      </h2>
      <p>
        {t(
          "Проверю исходный HTML одной открытой страницы. Скрипты не запускаются. Адрес и HTML не сохраняются в базе.",
          "Check the source HTML of one public page. Scripts do not run. The database stores neither the URL nor the HTML.",
        )}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        {manual ? (
          <textarea
            required
            placeholder="<html>…"
            aria-label="HTML"
            maxLength={1500000}
            value={html}
            onChange={(e) => setHtml(e.target.value)}
          />
        ) : (
          <input
            aria-label="URL"
            required
            maxLength={500}
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        )}
        <button className="primary" disabled={busy}>
          <Search size={18} />
          {busy ? t("Проверяю…", "Checking…") : t("Проверить", "Check page")}
        </button>
      </form>
      <div className="links">
        <button
          disabled={busy}
          onClick={() => {
            toggle(!manual);
            fail(false);
          }}
        >
          {manual
            ? t("Ввести адрес", "Enter URL")
            : t("Вставить HTML", "Paste HTML")}
        </button>
        <button disabled={busy} onClick={() => run(true)}>
          {t("Проверить пример", "Check sample")}
        </button>
      </div>
      {error && (
        <p role="alert">
          {t(
            "Страница недоступна. Проверьте публичный HTTPS-адрес или вставьте HTML до 1,5 МБ.",
            "Page unavailable. Check the public HTTPS address or paste HTML up to 1.5 MB.",
          )}
        </p>
      )}
      {result && (
        <>
          <h3>
            {result.url} ·{" "}
            {result.results.filter((f) => f.status === "pass").length}/7{" "}
            {t("пройдено", "passed")}
          </h3>
          {result.results.map((f) => (
            <div className="finding" key={f.check}>
              {f.status === "pass" ? (
                <CheckCircle2 color="#087343" />
              ) : (
                <CircleAlert color="#ad4f00" />
              )}
              <div>
                <b>{f.check.toUpperCase()}</b> ·{" "}
                {f.status === "pass"
                  ? t("Проверка пройдена", "Check passed")
                  : suggestion(f, en)}
                {f.evidence?.map((s, i) => (
                  <small key={i}>{s}</small>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
