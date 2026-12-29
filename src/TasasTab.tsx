import React, { useState } from "react";
import {
  CurrencyCode,
  ExchangeRates,
  syncDailyRatesWithoutAi,
} from "./orionEconEngine";

interface TasasTabProps {
  rates: ExchangeRates;
  onChangeRates: (next: Partial<ExchangeRates>) => void;
  currency: CurrencyCode;
  onChangeCurrency: (c: CurrencyCode) => void;
}

export const TasasTab: React.FC<TasasTabProps> = ({
  rates,
  onChangeRates,
  currency,
  onChangeCurrency,
}) => {
  const [syncing, setSyncing] = useState(false);

  const spreadPct =
    rates.bcvToBs > 0
      ? (
          ((rates.paraleloToBs - rates.bcvToBs) / rates.bcvToBs) *
          100
        ).toFixed(2)
      : "0.00";

  const handleSyncNow = async () => {
    setSyncing(true);
    const updated = await syncDailyRatesWithoutAi(rates, true);
    onChangeRates(updated);
    setSyncing(false);
  };

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-extrabold text-slate-900">Tasas del día</h2>

      <div className="flex gap-2 rounded-full bg-slate-100 p-1">
        {(
          [
            ["USD_BCV", "USD BCV"],
            ["BS", "Bs"],
            ["USD_PARALELO", "USD Paralelo"],
          ] as [CurrencyCode, string][]
        ).map(([code, label]) => (
          <button
            key={code}
            type="button"
            onClick={() => onChangeCurrency(code)}
            className={`flex-1 rounded-full py-2 text-xs font-bold transition ${
              currency === code ? "bg-blue-700 text-white" : "text-slate-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
        <div className="flex justify-between items-center">
          <span className="font-bold text-slate-600">TASA OFICIAL BCV</span>
          <span className="text-base font-extrabold text-blue-700">
            Bs {rates.bcvToBs.toFixed(4)}
          </span>
        </div>

        <div className="flex justify-between items-center">
          <span className="font-bold text-slate-600">
            DÓLAR PARALELO / BINANCE
          </span>
          <span className="text-base font-extrabold text-slate-900">
            Bs {rates.paraleloToBs.toFixed(2)}
          </span>
        </div>

        <div className="flex justify-between items-center pt-2 border-t border-slate-100">
          <span className="font-bold text-slate-600">BRECHA ENTRE TASAS</span>
          <span className="font-extrabold text-orange-600">{spreadPct}%</span>
        </div>

        <p className="text-[11px] text-slate-500">
          Última sincronización: {rates.lastDailySyncDate || "Pendiente"} · Sin
          costo de IA.
        </p>
      </div>

      <button
        type="button"
        onClick={handleSyncNow}
        className="w-full rounded-full bg-blue-700 py-3.5 text-xs font-extrabold uppercase tracking-wide text-white"
      >
        {syncing ? "ACTUALIZANDO..." : "ACTUALIZAR TASAS AHORA"}
      </button>
    </div>
  );
};