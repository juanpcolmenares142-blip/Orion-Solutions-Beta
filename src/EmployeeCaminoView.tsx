import React, { useState } from "react";
import {
  CurrencyCode,
  ExchangeRates,
  ProductItem,
  formatMoney,
} from "./orionEconEngine";

interface EmployeeCaminoViewProps {
  businessName: string;
  products: ProductItem[];
  currency: CurrencyCode;
  onChangeCurrency: (c: CurrencyCode) => void;
  rates: ExchangeRates;
  totalUnitsSold: number;
  objectiveUnits: number;
  remainingUnits: number;
  remainingMoneyUsd: number;
  declaredAverage: number;
  healthPct: number;
}

export const EmployeeCaminoView: React.FC<EmployeeCaminoViewProps> = ({
  businessName,
  products,
  currency,
  onChangeCurrency,
  rates,
  totalUnitsSold,
  objectiveUnits,
  remainingUnits,
  remainingMoneyUsd,
  declaredAverage,
  healthPct,
}) => {
  const [showMissingDetail, setShowMissingDetail] = useState(false);

  const CurrencyBar = () => (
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
  );

  if (showMissingDetail) {
    return (
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-slate-900">
            ¿Cuánto te falta vender?
          </h2>
          <button
            type="button"
            onClick={() => setShowMissingDetail(false)}
            className="text-xs font-extrabold text-blue-700"
          >
            ← Volver
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-base font-extrabold text-slate-900">
            {businessName}
          </p>
          <p className="text-xs text-slate-500">
            Empleado · {products.length} productos
          </p>
        </div>

        <CurrencyBar />

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-[10px] font-extrabold uppercase text-slate-500">
              TE FALTAN
            </p>
            <p className="text-2xl font-extrabold text-blue-700 mt-1">
              {remainingUnits} uds
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-[10px] font-extrabold uppercase text-slate-500">
              EN DINERO
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {formatMoney(remainingMoneyUsd, currency, rates)}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
          <p className="text-[10px] font-extrabold uppercase text-slate-500">
            AVANCE DEL MES
          </p>
          <p className="text-sm font-extrabold text-slate-900">
            {totalUnitsSold} de {Math.max(1, objectiveUnits)} ventas
          </p>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-blue-700 transition-all"
              style={{ width: `${healthPct}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <CurrencyBar />

      <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <h2 className="text-sm font-extrabold uppercase text-slate-900">
          {businessName}
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
            <p className="text-xl font-extrabold text-slate-900">
              • {totalUnitsSold}
            </p>
            <p className="text-[10px] font-extrabold uppercase text-slate-500 mt-1">
              VENTAS REGISTRADAS ESTE MES
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
            <p className="text-xl font-extrabold text-slate-900">
              🔥 {declaredAverage}
            </p>
            <p className="text-[10px] font-extrabold uppercase text-slate-500 mt-1">
              PROMEDIO DECLARADO DEL MES
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
          <p className="text-xl font-extrabold text-slate-900">
            ◎ {healthPct}%
          </p>
          <p className="text-[10px] font-extrabold uppercase text-slate-500 mt-1">
            DE TU OBJETIVO ({Math.max(1, objectiveUnits)} VENTAS)
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowMissingDetail(true)}
          className="w-full rounded-full bg-blue-700 py-3.5 px-4 text-xs font-extrabold uppercase tracking-wide text-white"
        >
          VER CUÁNTO ME FALTA VENDER
        </button>
      </section>
    </div>
  );
};