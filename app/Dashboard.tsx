"use client";
import { target } from "@/lib/model";
import { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Download,
  History,
  Bookmark,
  SlidersHorizontal,
  RotateCcw,
  X,
  Globe,
  MousePointerClick,
  Handshake,
  Check,
} from "lucide-react";
import {
  examples,
  schema,
  calculate,
  type Model,
  type Snapshot,
} from "@/lib/model";
import Audit, { suggestion, type Result } from "./Audit";
import Flow from "./Flow";
const api = (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/items";
const inputs = [
  "traffic",
  "leads",
  "sales",
  "ticket",
  "margin",
  "budget",
] as const;
const levers = ["seo", "site", "team"] as const;
const icons = [Globe, MousePointerClick, Handshake];
export default function Dashboard({ en }: { en: boolean }) {
  const t = (ru: string, eng: string) => (en ? eng : ru);
  const fmt = (n: number) =>
    n.toLocaleString(en ? "en-US" : "ru-RU", { maximumFractionDigits: 2 });
  const money = (n: number) => fmt(n) + " ₽";
  const pct = (n: number) => fmt(n * 100) + "%";
  const sectors = en
    ? ["Clinic", "Construction", "Online store", "My business"]
    : ["Клиника", "Строительство", "Интернет-магазин", "Мой бизнес"];
  const fields = en
    ? [
        "Visits",
        "Inquiries",
        "Sales",
        "Average sale, ₽",
        "Gross margin, %",
        "Growth budget, ₽",
      ]
    : [
        "Визиты",
        "Заявки",
        "Продажи",
        "Средний чек, ₽",
        "Валовая маржа, %",
        "Бюджет на рост, ₽",
      ];
  const tabs = en
    ? ["Growth model", "SEO check", "Action plan"]
    : ["Модель роста", "SEO-проверка", "План работ"];
  const [tab, go] = useState(0),
    [sector, choose] = useState(0),
    [d, set] = useState(examples[0]),
    [error, fail] = useState(false),
    [saved, store] = useState<Snapshot[]>([]),
    [status, note] = useState(""),
    [result, update] = useState<Result | null>(null),
    [done, mark] = useState<string[]>([]);
  const edit = useRef<HTMLDialogElement>(null),
    history = useRef<HTMLDialogElement>(null);
  const [draft, prepare] = useState(d);
  const c = calculate(d);
  const goal = target(d);
  const [emptyGoal, clearGoal] = useState(false);
  const titles = en
    ? ["Search traffic", "Site conversion", "Closing rate"]
    : ["Трафик из поиска", "Конверсия сайта", "Закрытие сделок"];
  const values = [
    [fmt(d.traffic), fmt(c.traffic)],
    [pct(c.cr), pct(c.nextCr)],
    [pct(c.close), pct(c.nextClose)],
  ];
  const options = levers
    .map((key, i) => ({
      title: titles[i],
      gain: calculate({ ...d, seo: 0, site: 0, team: 0, [key]: d[key] }).gain,
    }))
    .sort((a, b) => b.gain - a.gain);
  const tasks = [
    ...(!d.sales
      ? [
          t(
            "Уточните этап без продаж. Загрузите данные за период с закрытыми сделками для оценки роста.",
            "Check the sales baseline. Use a period with completed sales to model growth.",
          ),
        ]
      : []),
    ...(result
      ? result.results
          .filter((f) => f.status !== "pass")
          .map((f) => suggestion(f, en))
      : [
          t(
            "Проверьте посадочную страницу на вкладке SEO. Замечания появятся здесь.",
            "Run the SEO check to add page-specific actions here.",
          ),
        ]),
    ...(d.seo
      ? [
          t(
            "SEO · Сгруппировать коммерческие запросы по услугам и создать отдельные страницы. Цель по визитам — ",
            "SEO · Group purchase queries and create service pages. Target visits — ",
          ) + fmt(c.traffic),
        ]
      : []),
    ...(d.site
      ? [
          t(
            "Разработка · Сравнить короткую форму с текущей. Отслеживать отправку и качество заявок. Цель — ",
            "Development · Split-test a shorter form. Track submissions and lead quality. Target inquiries — ",
          ) + fmt(c.leads),
        ]
      : []),
    ...(d.team
      ? [
          t(
            "Продажи · Связать формы с CRM и назначить ответственных за первый контакт. Цель по сделкам — ",
            "Sales · Connect forms to CRM and assign follow-ups. Target deals — ",
          ) + fmt(c.sales),
        ]
      : []),
    t(
      "Экономика · Сверить затраты и валовую прибыль с фактом через месяц. Для окупаемости нужно дополнительных продаж — ",
      "Review spend and gross profit after one month. Extra sales needed to break even — ",
    ) + fmt(c.needed),
  ];
  function change(model: Model, i = sector) {
    set(model);
    if (i !== sector) update(null);
    choose(i);
    mark([]);
    note("");
  }
  function open() {
    prepare(d);
    fail(false);
    edit.current?.showModal();
  }
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "ru";
    fetch(api)
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(store)
      .catch(() => note(en ? "History unavailable" : "История недоступна"));
  }, [en]);
  async function save() {
    note("…");
    try {
      const r = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: d, sector }),
      });
      if (!r.ok) throw Error();
      store(await r.json());
      note(t("Сохранено", "Saved"));
    } catch {
      note(
        t(
          "Ошибка сохранения. Обновите страницу.",
          "Save failed. Refresh the page.",
        ),
      );
    }
  }
  function plan() {
    go(2);
    window.scrollTo(0, 0);
  }
  const subtitle = t("Сценарий на месяц", "Monthly scenario");
  return (
    <main>
      <header>
        <div className="logo">
          <svg width="35" height="35" viewBox="0 0 40 40" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                d={`M${i * 9 + 2} 36 V${24 - i * 7} l7 -3 V33Z`}
                fill={["#7251ef", "#835fff", "#9680ff", "#b5fc6d"][i]}
              />
            ))}
          </svg>
          Growth Map
        </div>
        <nav>
          {tabs.map((v, i) => (
            <button key={v} aria-pressed={tab === i} onClick={() => go(i)}>
              {v}
              {i === 1 && result ? " ✓" : ""}
            </button>
          ))}
        </nav>
        <button
          className="history"
          onClick={() => history.current?.showModal()}
        >
          <History size={18} />
          {t("История", "History")}
        </button>
      </header>
      <div className="wrap">
        <div className="intro">
          <div>
            <div className="eyebrow">
              {t(
                "Nikita Digital  /  Аналитика бизнеса",
                "Nikita Digital  /  Business analytics",
              )}
            </div>
            <h1>
              {
                [
                  t("Как увеличить выручку?", "What drives revenue growth?"),
                  t("Диагностика сайта", "Website review"),
                  t("План на 30 дней", "30-day action plan"),
                ][tab]
              }
            </h1>
          </div>
          <div className="topactions">
            <button className="btn" onClick={() => window.print()}>
              <Download size={17} />
              {t("Отчёт PDF", "Print PDF")}
            </button>
            <button
              className="primary"
              title={t(
                "В историю сохраняются только параметры расчёта",
                "Only model parameters are saved",
              )}
              onClick={save}
              disabled={status === "…"}
            >
              <Bookmark size={17} />
              {status === "…" ? status : t("Сохранить", "Save")}
            </button>
          </div>
        </div>
        {status && <p role="status">{status}</p>}
        <section hidden={tab !== 0} className="model">
          <div className="bar">
            <span>
              {sector === 3
                ? t("Ваши данные", "Your data")
                : t("Пример", "Example")}
            </span>
            {sectors.slice(0, 3).map((v, i) => (
              <button
                aria-pressed={i === sector}
                key={i}
                onClick={() => change(examples[i], i)}
              >
                {v}
              </button>
            ))}
            <button className="custom" onClick={open}>
              <SlidersHorizontal size={16} />
              {sector === 3
                ? t("Изменить данные", "Edit data")
                : t("Ввести свои цифры", "Enter my numbers")}
            </button>
          </div>
          <div className="layout">
            <div className="left">
              <article className="hero">
                <div className="over">
                  {t("Выручка по сценарию", "Scenario revenue")}{" "}
                  <span>⁄ {t("мес.", "mo.")}</span>
                </div>
                <div className="amount">
                  <strong>{money(c.after)}</strong>
                  <span>
                    <ArrowUpRight size={18} />
                    {c.before ? pct(c.delta / c.before) : "—"}
                  </span>
                </div>
                <div className="sub">
                  {t("Прибавка к текущей выручке", "Additional revenue")}{" "}
                  <b>+{money(c.delta)}</b>
                </div>
                <Flow d={d} en={en} money={money} />
              </article>
              <div className="stats">
                {[
                  t("Визиты", "Visits"),
                  t("Заявки", "Leads"),
                  t("Продажи", "Sales"),
                ].map((v, i) => (
                  <div key={v}>
                    {v}
                    <div>
                      <b>{fmt([c.traffic, c.leads, c.sales][i])}</b>
                      <span>
                        +
                        {fmt(
                          [
                            c.traffic - d.traffic,
                            c.leads - d.leads,
                            c.sales - d.sales,
                          ][i],
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <aside className="box">
              <div className="row">
                <h2>{t("Рычаги роста", "Growth drivers")}</h2>
                <button
                  aria-label={t("Сбросить прирост", "Zero growth")}
                  onClick={() => change({ ...d, seo: 0, site: 0, team: 0 })}
                >
                  <RotateCcw size={18} />
                </button>
              </div>
              {levers.map((key, i) => {
                const Icon = icons[i];
                return (
                  <label className="lever" key={key}>
                    <span className="row">
                      <b>
                        <Icon size={18} />
                        {titles[i]}
                      </b>
                      <em>+{d[key]}%</em>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={d[key]}
                      aria-label={titles[i]}
                      onChange={(e) => change({ ...d, [key]: +e.target.value })}
                      style={{
                        backgroundImage:
                          "linear-gradient(to right,#6944f6 " +
                          d[key] +
                          "%,#e7e6ef " +
                          d[key] +
                          "%)",
                      }}
                    />
                    <span className="from">
                      {values[i][0]} <ArrowRight size={13} /> {values[i][1]}
                    </span>
                  </label>
                );
              })}
              <div className="profit">
                <div>
                  {t("Эффект после затрат", "Net incremental contribution")}
                </div>
                <strong>
                  {c.gain > 0 ? "+" : ""}
                  {money(c.gain)}
                </strong>
                <small>
                  {t("Маржа", "Margin")} {d.margin}% · {t("Бюджет", "Budget")}{" "}
                  {money(d.budget)}
                </small>
              </div>
              <button className="primary wide" onClick={plan}>
                {t("Получить план работ", "Build action plan")}
                <ArrowRight size={18} />
              </button>
            </aside>
          </div>
          <section className="goal box">
            <div>
              <h2>{t("От цели к продажам", "Work back from your goal")}</h2>
              <p>
                {t(
                  "При текущих визитах, среднем чеке и доле закрытых сделок",
                  "Holding current traffic, average sale and closing rate constant",
                )}
              </p>
              <label>
                {t("Цель по выручке за месяц, ₽", "Monthly revenue goal, ₽")}
                <input
                  type="number"
                  min={1}
                  max={10000000000000}
                  value={emptyGoal ? "" : d.goal}
                  onBlur={() => clearGoal(false)}
                  onChange={(e) => {
                    const v = e.target.valueAsNumber;
                    clearGoal(!e.target.value);
                    if (Number.isSafeInteger(v) && v > 0 && v <= 1e13)
                      change({ ...d, goal: v });
                  }}
                  onFocus={(e) => e.currentTarget.select()}
                />
              </label>
            </div>
            <div>
              <b>{fmt(goal.sales)}</b>
              {t("продаж для цели", "sales needed")}
            </div>
            <div>
              <b>{goal.leads === null ? "—" : fmt(goal.leads)}</b>
              {t("нужно заявок", "leads needed")}
            </div>
            <div>
              <b>{goal.cr === null || goal.cr > 1 ? "—" : pct(goal.cr)}</b>
              {t("конверсия сайта", "site conversion")}
            </div>
            <p className="difference">
              {goal.cr === null
                ? t(
                    "Для расчёта конверсии нужны продажи.",
                    "Sales are required for this estimate.",
                  )
                : goal.cr > 1
                  ? t(
                      "С текущим трафиком цель недостижима. Пересмотрите трафик, чек или работу отдела продаж.",
                      "Increase visits, order size or closing rate to reach this goal.",
                    )
                  : c.after >= d.goal
                    ? t(
                        "Текущий сценарий покрывает цель.",
                        "This scenario reaches your target.",
                      )
                    : t(
                        "До цели в выбранном сценарии остаётся ",
                        "Gap in this scenario: ",
                      ) + money(d.goal - c.after)}
            </p>
          </section>
          <details>
            <summary>
              {t("Как рассчитана модель", "How this model works")}
            </summary>
            {t(
              "Используйте данные одного канала за месяц. Ползунки задают относительный рост, например 2% + 25% = 2,5%. Визиты, заявки и продажи округляются на каждом шаге. Каждый этап на графике добавляет одно изменение к предыдущему. Эффект равен приросту выручки × валовая маржа минус дополнительный бюджет. Постоянные расходы и налоги не учтены. Это гипотеза, без гарантий результата.",
              "Use one channel over one month. Sliders set relative growth. Visits, leads and sales round at each step. Each stage adds one more change. Contribution equals additional revenue × gross margin minus growth budget. Fixed costs and taxes excluded. Outcomes are hypothetical.",
            )}
          </details>
        </section>
        <div hidden={tab !== 1} className="auditGrid">
          <Audit
            en={en}
            result={result}
            update={(r) => {
              update(r);
              mark([]);
            }}
          />
          <aside className="box">
            <h2>{t("От визита до сделки", "Visits to sales")}</h2>
            <p>{t("Цель по заявкам за месяц", "Monthly lead target")}</p>
            <strong>
              {d.leads} → {c.leads}
            </strong>
            <p>
              {t(
                "Проверка показывает состояние разметки. Оцените прирост трафика отдельно, по своим данным из аналитики.",
                "Check markup here. Estimate traffic growth separately using your analytics.",
              )}
            </p>
            <button className="primary wide" onClick={plan}>
              {t("К плану работ", "View plan")}
              <ArrowRight size={18} />
            </button>
          </aside>
        </div>
        <section hidden={tab !== 2} className="plan box">
          <h2>
            {sectors[sector]} · {subtitle}
          </h2>
          <p>
            {t("Выручка", "Revenue")} {money(c.before)} → {money(c.after)} ·{" "}
            {t("Эффект после затрат", "Incremental contribution")}{" "}
            {money(c.gain)}
          </p>
          <div className="compare">
            <h3>
              {t(
                "Если выбрать одно направление",
                "What if you focus on one change?",
              )}
            </h3>
            <p>
              {t(
                "Для сравнения выделяем весь бюджет каждому варианту по отдельности. Остальные показатели остаются исходными.",
                "Each option uses the full budget on its own. All other drivers stay at baseline.",
              )}
            </p>
            {options.map((opt) => (
              <div className="row" key={opt.title}>
                <b>{opt.title}</b>
                <strong>
                  {opt.gain > 0 ? "+" : ""}
                  {money(opt.gain)}
                </strong>
              </div>
            ))}
            <p>
              {options[0].gain <= 0
                ? t(
                    "Ни один вариант по отдельности не даёт положительного эффекта при этом бюджете.",
                    "None of the individual options has a positive contribution at this budget.",
                  )
                : options[0].gain === options[1].gain
                  ? t(
                      "При равном результате начните с наименее затратного теста.",
                      "For a tie, start with the least expensive test.",
                    )
                  : t(
                      "Наибольший расчётный эффект даёт направление «",
                      "The largest estimated contribution comes from “",
                    ) +
                    options[0].title +
                    t(
                      "». Сначала проверьте стоимость и достижимость этой гипотезы.",
                      "”. Check cost and feasibility first.",
                    )}
            </p>
          </div>
          {c.gain <= 0 && (
            <p role="alert">
              {t(
                "При этих допущениях дополнительная маржа не превышает бюджет. Пересмотрите расходы до запуска.",
                "Additional gross profit does not exceed spend. Review the budget before launch.",
              )}
            </p>
          )}
          {tasks.map((task) => (
            <label key={task}>
              <input
                type="checkbox"
                checked={done.includes(task)}
                onChange={() =>
                  mark(
                    done.includes(task)
                      ? done.filter((x) => x !== task)
                      : [...done, task],
                  )
                }
              />
              {task}
            </label>
          ))}
          <div className="row">
            <button onClick={() => go(0)}>
              <ArrowLeft size={16} />
              {tabs[0]}
            </button>
            <span>
              <Check size={16} /> {done.length} / {tasks.length}
            </span>
          </div>
        </section>
        <div className="foot">
          <span>
            {t(
              "Сценарный расчёт · без гарантии роста",
              "Scenario model · illustrative results",
            )}
          </span>
          <a href="https://t.me/Nikituk_s" target="_blank" rel="noreferrer">
            {t("Обсудить проект с Никитой", "Discuss with Nikita")}{" "}
            <ArrowUpRight size={18} />
          </a>
        </div>
        <div className="print">
          <p>
            {t("Цель", "Goal")} — {money(d.goal)} · {goal.sales}{" "}
            {t("продаж", "sales")}
          </p>
          {fields.map((v, i) => (
            <p key={v}>
              {v} — {fmt(d[inputs[i]])}
            </p>
          ))}
          {titles.map((v, i) => (
            <p key={v}>
              {v} — {values[i].join(" → ")}
            </p>
          ))}
          {result?.url}
        </div>
      </div>
      <dialog ref={edit}>
        <div className="row">
          <h2>{t("Данные за месяц", "Monthly figures")}</h2>
          <button
            aria-label={t("Закрыть", "Close")}
            onClick={() => edit.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>
          {t(
            "Один канал за одинаковый период. Оставьте только продажи из указанных заявок.",
            "Use a single channel and period. Count sales from these inquiries only.",
          )}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!schema.safeParse(draft).success) {
              fail(true);
              return;
            }
            change(draft, 3);
            edit.current?.close();
          }}
        >
          <div className="fields">
            {inputs.map((key, i) => (
              <label key={key}>
                {fields[i]}
                <input
                  type="number"
                  required
                  min={["traffic", "ticket", "margin"].includes(key) ? 1 : 0}
                  max={[1000000, 1000000, 1000000, 10000000, 100, 100000000][i]}
                  value={Number.isNaN(draft[key]) ? "" : draft[key]}
                  onChange={(e) =>
                    prepare({ ...draft, [key]: e.target.valueAsNumber })
                  }
                />
              </label>
            ))}
          </div>
          {error && (
            <p role="alert">
              {t(
                "Продаж не может быть больше заявок, а заявок — больше визитов.",
                "Sales cannot exceed leads, and leads cannot exceed visits.",
              )}
            </p>
          )}
          <button className="primary wide">
            {t("Пересчитать", "Recalculate")}
            <ArrowRight size={18} />
          </button>
        </form>
      </dialog>
      <dialog ref={history}>
        <div className="row">
          <h2>{t("Последние расчёты", "Recent scenarios")}</h2>
          <button
            aria-label={t("Закрыть", "Close")}
            onClick={() => history.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>
          {t(
            "Здесь видны последние 10 сохранённых моделей этого браузера. Результаты SEO-проверки и отметки задач в них не входят.",
            "Last 10 saved models in this browser. Checks and task progress are excluded.",
          )}
        </p>
        {!saved.length && (
          <p>
            {t(
              "Сохраните первый расчёт на главном экране.",
              "Save your first scenario from the dashboard.",
            )}
          </p>
        )}
        {saved.map((s) => (
          <button
            className="snapshot"
            key={s.date}
            onClick={() => {
              change(s.model, s.sector);
              go(0);
              history.current?.close();
            }}
          >
            {sectors[s.sector]} ·{" "}
            {new Date(s.date).toLocaleString(en ? "en-US" : "ru-RU")}{" "}
            <b>{money(calculate(s.model).after)}</b>
          </button>
        ))}
      </dialog>
    </main>
  );
}
