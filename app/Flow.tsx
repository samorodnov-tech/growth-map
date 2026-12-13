import { useState } from "react";
import { calculate, type Model } from "@/lib/model";
export default function Flow({
  d,
  en,
  money,
}: {
  d: Model;
  en: boolean;
  money: (v: number) => string;
}) {
  const [selected, select] = useState<number | null>(null);
  const amounts = [0, 1, 2, 3].map(
    (i) =>
      calculate({
        ...d,
        seo: i ? d.seo : 0,
        site: i >= 2 ? d.site : 0,
        team: i >= 3 ? d.team : 0,
      }).after,
  );
  const labels = en
    ? ["Today", "+ Traffic", "+ Website", "+ Sales"]
    : ["Сейчас", "+ Трафик", "+ Сайт", "+ Продажи"];
  const points = amounts.map((v, i) => ({
    x: 63 + i * 208,
    y: 151 - (118 * (v - amounts[0])) / Math.max(1, amounts[3] - amounts[0]),
  }));
  return (
    <div className="plot">
      <svg viewBox="0 0 750 220" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="flow">
            <stop stopColor="#7351ff" />
            <stop offset=".38" stopColor="#a078ff" />
            <stop offset=".68" stopColor="#49ddee" />
            <stop offset="1" stopColor="#bcff66" />
          </linearGradient>
          <linearGradient id="area" x2="0" y2="1">
            <stop stopColor="#68caff" stopOpacity=".22" />
            <stop offset="1" stopColor="#7650ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[35, 93, 151, 209].map((y) => (
          <path
            key={y}
            d={"M0 " + y + "h750"}
            stroke="#ffffff16"
            strokeDasharray="3 6"
          />
        ))}
        {points.map(({ x }, i) => (
          <path
            key={x}
            d={"M" + x + " 0v220"}
            stroke={selected === i ? "#ffffff99" : "#ffffff22"}
          />
        ))}
        {Array.from({ length: 52 }, (_, j) => {
          const f = j / 51;
          let path = "M63 151";
          for (let i = 1; i < 4; i++) {
            const a = points[i - 1],
              b = points[i],
              swing = (i % 2 ? 1 : -1) * (b.y === a.y ? 0 : 1);
            path +=
              " C" +
              (a.x + 81) +
              " " +
              (a.y + 75 * f * swing) +
              " " +
              (b.x - 81) +
              " " +
              (b.y - 75 * f * swing) +
              " " +
              b.x +
              " " +
              b.y;
          }
          return j === 0 ? (
            <g key={j}>
              <path d={path + "V220H63Z"} fill="url(#area)" />
              <path d={path} stroke="url(#flow)" strokeWidth="4" fill="none" />
            </g>
          ) : (
            <path
              key={j}
              d={path}
              stroke="url(#flow)"
              strokeWidth="1"
              opacity={0.95 - 0.7 * f}
              fill="none"
            />
          );
        })}
        {points.map(({ x, y }, i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={selected === i ? 22 : 14} fill="#fff2" />
            <circle
              cx={x}
              cy={y}
              r="7"
              stroke="white"
              strokeWidth="3"
              fill={["#9466ff", "#ac78ff", "#49ddee", "#bcff66"][i]}
            />
          </g>
        ))}
      </svg>
      <div className="ticks">
        {labels.map((label, i) => (
          <button
            key={label}
            aria-pressed={selected === i}
            onClick={() => select(selected === i ? null : i)}
          >
            {label}
            <b>{money(amounts[i])}</b>
          </button>
        ))}
      </div>
      <div className="legend" aria-live="polite">
        {selected === null
          ? en
            ? "Select a stage to see its contribution to monthly revenue"
            : "Выберите этап, чтобы увидеть его вклад в выручку"
          : selected === 0
            ? (en ? "Current monthly revenue" : "Текущая выручка за месяц") +
              " · " +
              money(amounts[0])
            : labels[selected] +
              "   +" +
              money(amounts[selected] - amounts[selected - 1]) +
              (en ? " vs previous stage" : " к предыдущему этапу")}
      </div>
    </div>
  );
}
