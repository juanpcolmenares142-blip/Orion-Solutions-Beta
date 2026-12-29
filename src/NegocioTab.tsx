import React, { useState } from "react";
import {
  CurrencyCode,
  ExchangeRates,
  ProductItem,
  formatMoney,
} from "./orionEconEngine";

interface NegocioTabProps {
  businessName: string;
  onChangeBusinessName: (name: string) => void;
  accessCode: string;
  accessLabel: string;
  username: string;
  currency: CurrencyCode;
  onChangeCurrency: (c: CurrencyCode) => void;
  rates: ExchangeRates;
  products: ProductItem[];
  totalFixedUsd: number;
  onLogout: () => void;
}

export const NegocioTab: React.FC<NegocioTabProps> = ({
  businessName,
  onChangeBusinessName,
  accessCode,
  accessLabel,
  username,
  currency,
  onChangeCurrency,
  rates,
  products,
  totalFixedUsd,
  onLogout,
}) => {
  const [newPass, setNewPass] = useState("");
  const [repeatPass, setRepeatPass] = useState("");
  const [passStatus, setPassStatus] = useState<string | null>(null);

  const revenueUsd = products.reduce(
    (acc, p) => acc + p.sales.reduce((sAcc, s) => sAcc + s.incomeUsd, 0),
    0
  );
  const varCostUsd = products.reduce(
    (acc, p) =>
      acc + p.sales.reduce((sAcc, s) => sAcc + s.units * p.variableCostUsd, 0),
    0
  );
  const netUsd = revenueUsd - varCostUsd - totalFixedUsd;

  const handleSavePass = () => {
    if (newPass.trim().length < 6) {
      setPassStatus("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (newPass !== repeatPass) {
      setPassStatus("Las contraseñas no coinciden.");
      return;
    }
    setPassStatus("Contraseña guardada localmente.");
    setNewPass("");
    setRepeatPass("");
  };

  return (
    <div className="p-4 space-y-4">
      <h2 className="text-xl font-extrabold text-slate-900">Mi negocio</h2>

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

      <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-600">
            Nombre del negocio
          </label>
          <input
            value={businessName}
            onChange={(e) => onChangeBusinessName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
          />
        </div>

        <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
          <p className="font-extrabold text-slate-800">
            Tu acceso: {accessCode} · {username}
          </p>
          <p className="text-slate-600">{accessLabel}</p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 text-xs">
        <h3 className="text-sm font-extrabold text-slate-900">
          Ingresos, costos y ganancia del mes
        </h3>
        <div className="flex justify-between py-1 border-b border-slate-100">
          <span className="text-slate-600">Ingresos</span>
          <span className="font-extrabold">
            {formatMoney(revenueUsd, currency, rates)}
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-slate-100">
          <span className="text-slate-600">Costos variables</span>
          <span className="font-extrabold">
            {formatMoney(varCostUsd, currency, rates)}
          </span>
        </div>
        <div className="flex justify-between py-1 border-b border-slate-100">
          <span className="text-slate-600">Costos fijos</span>
          <span className="font-extrabold">
            {formatMoney(totalFixedUsd, currency, rates)}
          </span>
        </div>
        <div className="flex justify-between py-1">
          <span className="font-bold text-slate-800">Resultado neto</span>
          <span
            className={`font-extrabold ${
              netUsd >= 0 ? "text-emerald-700" : "text-orange-600"
            }`}
          >
            {formatMoney(netUsd, currency, rates)}
          </span>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs">
        <h3 className="text-sm font-extrabold text-slate-900">
          Crear o actualizar contraseña
        </h3>
        <input
          type="password"
          value={newPass}
          onChange={(e) => setNewPass(e.target.value)}
          placeholder="Nueva contraseña (mín. 6 caracteres)"
          className="w-full rounded-xl border border-slate-300 px-3 py-2"
        />
        <input
          type="password"
          value={repeatPass}
          onChange={(e) => setRepeatPass(e.target.value)}
          placeholder="Repetir contraseña"
          className="w-full rounded-xl border border-slate-300 px-3 py-2"
        />
        {passStatus && (
          <p className="text-xs font-bold text-blue-700">{passStatus}</p>
        )}
        <button
          type="button"
          onClick={handleSavePass}
          className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold uppercase text-white"
        >
          GUARDAR CONTRASEÑA
        </button>
      </section>

      <button
        type="button"
        onClick={onLogout}
        className="w-full rounded-full border border-red-200 bg-red-50 py-3 text-xs font-extrabold uppercase text-red-600"
      >
        CERRAR SESIÓN
      </button>
    </div>
  );
};