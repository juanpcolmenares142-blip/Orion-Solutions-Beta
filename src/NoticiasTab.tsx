import React, { useState } from "react";

interface NewsItem {
  id: string;
  region: "Venezuela" | "Internacional";
  source: string;
  dateLabel: string;
  title: string;
  summary: string;
  url: string;
}

const OFFICIAL_NEWS_FEEDS: NewsItem[] = [
  {
    id: "n-1",
    region: "Venezuela",
    source: "Banco Central de Venezuela (BCV)",
    dateLabel: "Actualización diaria",
    title: "Tipo de cambio oficial de referencia y liquidez bancaria",
    summary:
      "Consulta el tipo de cambio oficial ponderado de las mesas cambiarias y las estadísticas monetarias oficiales sin consumo de créditos de IA.",
    url: "https://www.bcv.org.ve",
  },
  {
    id: "n-2",
    region: "Internacional",
    source: "Fondo Monetario Internacional (FMI)",
    dateLabel: "Perspectivas económicas",
    title: "Dinámica macroeconómica, inflación y comercio global",
    summary:
      "Resumen de proyecciones de crecimiento, tipos de interés y mercados internacionales para anticipar costos de reposición.",
    url: "https://www.imf.org",
  },
  {
    id: "n-3",
    region: "Internacional",
    source: "Banco Central Europeo (BCE)",
    dateLabel: "Boletín económico",
    title: "Política monetaria y estabilidad de precios",
    summary:
      "Seguimiento de decisiones de política monetaria y condiciones financieras internacionales.",
    url: "https://www.ecb.europa.eu",
  },
];

export const NoticiasTab: React.FC = () => {
  const [filter, setFilter] = useState<
    "Todas" | "Venezuela" | "Internacional"
  >("Todas");
  const [paused, setPaused] = useState(false);

  const visibleNews = OFFICIAL_NEWS_FEEDS.filter((item) =>
    filter === "Todas" ? true : item.region === filter
  );

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-slate-900">
          Noticias económicas
        </h2>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold text-slate-700"
        >
          {paused ? "Reanudar" : "Pausar actualizaciones"}
        </button>
      </div>

      <div className="flex gap-2">
        {(["Todas", "Venezuela", "Internacional"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
              filter === tab
                ? "bg-blue-700 text-white"
                : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visibleNews.map((item) => (
          <article
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2"
          >
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase text-blue-700">
              <span>{item.source}</span>
              <span className="text-slate-400">{item.dateLabel}</span>
            </div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {item.title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {item.summary}
            </p>
            <a
              href={item.url}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-xs font-extrabold text-blue-700 pt-1"
            >
              Ver fuente oficial →
            </a>
          </article>
        ))}
      </div>
    </div>
  );
};