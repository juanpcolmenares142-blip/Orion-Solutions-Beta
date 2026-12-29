import React, { useMemo, useState } from "react";
import {
  CurrencyCode,
  ExchangeRates,
  PaymentMethod,
  ProductItem,
  TabId,
  formatMoney,
} from "./orionEconEngine";
import { NegocioTab } from "./NegocioTab";
import { TasasTab } from "./TasasTab";
import { NoticiasTab } from "./NoticiasTab";

interface BarberiaEmployeeFullProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
  accessCode: string;
  businessName: string;
  onChangeBusinessName: (name: string) => void;
  username: string;
  currency: CurrencyCode;
  onChangeCurrency: (c: CurrencyCode) => void;
  rates: ExchangeRates;
  onChangeRates: (next: Partial<ExchangeRates>) => void;
  products: ProductItem[];
  onChangeProducts: (next: ProductItem[]) => void;
  totalFixedUsd: number;
  breakEvenUnits: number;
  onRecordSale: (
    productId: string,
    units: number,
    paymentMethod: PaymentMethod,
    reference?: string,
    seller?: string
  ) => void;
  onLogout: () => void;
}

export const BarberiaEmployeeFull: React.FC<BarberiaEmployeeFullProps> = ({
  activeTab,
  onChangeTab,
  accessCode,
  businessName,
  onChangeBusinessName,
  username,
  currency,
  onChangeCurrency,
  rates,
  onChangeRates,
  products,
  onChangeProducts,
  totalFixedUsd,
  breakEvenUnits,
  onRecordSale,
  onLogout,
}) => {
  const [showMissingView, setShowMissingView] = useState(false);
  const [viewMode, setViewMode] = useState<"lista" | "categorias">("lista");
  const [unitsMap, setUnitsMap] = useState<Record<string, number>>({});
  const [methodMap, setMethodMap] = useState<Record<string, PaymentMethod>>({});
  const [refMap, setRefMap] = useState<Record<string, string>>({});
  const [sellerMap, setSellerMap] = useState<Record<string, string>>({});
  const [photoMap, setPhotoMap] = useState<Record<string, string>>({});
  const [openSaleBoxId, setOpenSaleBoxId] = useState<string | null>(null);
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("6");
  const [newCost, setNewCost] = useState("1");
  const [newTarget, setNewTarget] = useState("25");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const summary = useMemo(() => {
    const totalSoldUnits = products.reduce(
      (acc, p) => acc + p.sales.reduce((sAcc, s) => sAcc + s.units, 0),
      0
    );
    const declaredAverage = products.reduce(
      (acc, p) => acc + (p.monthlyTargetUnits || 25),
      0
    );
    const objectiveCount = Math.max(1, breakEvenUnits || 22);
    const objectivePct = Math.min(
      100,
      Math.round((totalSoldUnits / objectiveCount) * 100)
    );
    const missingUnits = Math.max(0, objectiveCount - totalSoldUnits);
    const avgPriceUsd =
      products.length > 0
        ? products.reduce((acc, p) => acc + p.priceUsd, 0) / products.length
        : 0;
    const missingMoneyUsd = missingUnits * avgPriceUsd;

    return {
      totalSoldUnits,
      declaredAverage,
      objectiveCount,
      objectivePct,
      missingUnits,
      missingMoneyUsd,
    };
  }, [products, breakEvenUnits]);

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

  return (
    <div className="space-y-4">
      {savedNotice && (
        <div className="mx-4 mt-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-extrabold text-blue-700">
          {savedNotice}
        </div>
      )}

      {activeTab === "camino" &&
        (showMissingView ? (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-slate-900">
                ¿Cuánto te falta vender?
              </h2>
              <button
                type="button"
                onClick={() => setShowMissingView(false)}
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
                  {summary.missingUnits} uds
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-[10px] font-extrabold uppercase text-slate-500">
                  EN DINERO
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {formatMoney(summary.missingMoneyUsd, currency, rates)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
              <p className="text-[10px] font-extrabold uppercase text-slate-500">
                AVANCE DEL MES
              </p>
              <p className="text-sm font-extrabold text-slate-900">
                {summary.totalSoldUnits} de {summary.objectiveCount} ventas
              </p>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-blue-700 transition-all"
                  style={{ width: `${summary.objectivePct}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            <CurrencyBar />

            <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
              <h2 className="text-sm font-extrabold uppercase text-slate-900">
                {businessName}
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <p className="text-xl font-extrabold text-slate-900">
                    • {summary.totalSoldUnits}
                  </p>
                  <p className="text-[10px] font-extrabold uppercase text-slate-500 mt-1">
                    VENTAS REGISTRADAS ESTE MES
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <p className="text-xl font-extrabold text-slate-900">
                    🔥 {summary.declaredAverage}
                  </p>
                  <p className="text-[10px] font-extrabold uppercase text-slate-500 mt-1">
                    PROMEDIO DECLARADO DEL MES
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
                <p className="text-xl font-extrabold text-slate-900">
                  ◎ {summary.objectivePct}%
                </p>
                <p className="text-[10px] font-extrabold uppercase text-slate-500 mt-1">
                  DE TU OBJETIVO ({summary.objectiveCount} VENTAS)
                </p>
              </div>

              <div className="rounded-2xl bg-blue-50/70 p-4 text-xs leading-relaxed text-slate-700">
                Los costos fijos y los costos variables los maneja el jefe del
                negocio, por eso están bloqueados aquí. Tú registra tus ventas y
                revisa cuánto falta para la meta del mes.
              </div>

              <button
                type="button"
                onClick={() => setShowMissingView(true)}
                className="w-full rounded-full bg-blue-700 py-3.5 px-4 text-xs font-extrabold uppercase tracking-wide text-white"
              >
                VER CUÁNTO ME FALTA VENDER
              </button>
            </section>
          </div>
        ))}

      {activeTab === "productos" && (
        <div className="p-4 space-y-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-extrabold text-slate-900">
              Mis productos
            </h2>
            <p className="text-xs text-slate-500">
              Edita el nombre, registra tus ventas del día y revisa los números
              en la moneda que prefieras.
            </p>
          </div>

          <CurrencyBar />

          <div className="flex rounded-full bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode("lista")}
              className={`flex-1 py-2 rounded-full ${
                viewMode === "lista"
                  ? "bg-blue-700 text-white"
                  : "text-slate-700"
              }`}
            >
              Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode("categorias")}
              className={`flex-1 py-2 rounded-full ${
                viewMode === "categorias"
                  ? "bg-blue-700 text-white"
                  : "text-slate-700"
              }`}
            >
              Por categorías
            </button>
          </div>

          {products.map((prod) => {
            const units = unitsMap[prod.id] ?? 1;
            const method = methodMap[prod.id] ?? "Punto";
            const refVal = refMap[prod.id] ?? "";
            const seller = sellerMap[prod.id] ?? "";
            const photoName = photoMap[prod.id] ?? "";
            const soldUnits = prod.sales.reduce((acc, s) => acc + s.units, 0);
            const monthRevenue = prod.sales.reduce(
              (acc, s) => acc + s.incomeUsd,
              0
            );
            const monthProfit = prod.sales.reduce(
              (acc, s) => acc + s.profitUsd,
              0
            );
            const unitMargin = prod.priceUsd - prod.variableCostUsd;
            const marginPct =
              prod.priceUsd > 0
                ? Math.round((unitMargin / prod.priceUsd) * 100)
                : 0;
            const isSaleOpen = openSaleBoxId === prod.id;
            const isHistoryOpen = openHistoryId === prod.id;

            return (
              <div
                key={prod.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-700">
                    PRODUCTO
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                    {prod.category || "BARBERÍA"}
                  </span>
                </div>

                <input
                  value={prod.name}
                  onChange={(e) =>
                    onChangeProducts(
                      products.map((item) =>
                        item.id === prod.id
                          ? { ...item, name: e.target.value }
                          : item
                      )
                    )
                  }
                  className="w-full rounded-xl border-2 border-indigo-500 bg-white px-3 py-2 text-sm font-extrabold text-slate-900"
                />

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-[10px] font-extrabold text-slate-500">
                      PRECIO
                    </p>
                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                      {formatMoney(prod.priceUsd, currency, rates)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-[10px] font-extrabold text-slate-500">
                      COSTO VAR.
                    </p>
                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                      {formatMoney(prod.variableCostUsd, currency, rates)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-[10px] font-extrabold text-slate-500">
                      VENTAS MES
                    </p>
                    <p className="text-sm font-extrabold text-indigo-700 mt-0.5">
                      {soldUnits}{" "}
                      <span className="text-slate-400">
                        / {prod.monthlyTargetUnits || 25}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-800">
                  📈 Margen de contribución:{" "}
                  {formatMoney(unitMargin, currency, rates)} ({marginPct}%)
                </div>

                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenSaleBoxId(isSaleOpen ? null : prod.id)
                    }
                    className="flex w-full items-center justify-between px-3.5 py-3 text-xs font-extrabold text-slate-800"
                  >
                    <span>📋 Registrar venta</span>
                    <span>{isSaleOpen ? "▲" : "▼"}</span>
                  </button>

                  {isSaleOpen && (
                    <div className="border-t border-slate-100 p-3 space-y-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setUnitsMap((prev) => ({
                              ...prev,
                              [prod.id]: Math.max(1, (prev[prod.id] ?? 1) - 1),
                            }))
                          }
                          className="h-10 w-10 rounded-full border border-slate-300 font-bold"
                        >
                          −
                        </button>
                        <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 py-2 text-center text-sm font-extrabold">
                          {units} unidades
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setUnitsMap((prev) => ({
                              ...prev,
                              [prod.id]: (prev[prod.id] ?? 1) + 1,
                            }))
                          }
                          className="h-10 w-10 rounded-full border border-slate-300 font-bold"
                        >
                          +
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            "Punto",
                            "Transferencia",
                            "Efectivo",
                            "Pago móvil",
                          ] as PaymentMethod[]
                        ).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() =>
                              setMethodMap((prev) => ({
                                ...prev,
                                [prod.id]: m,
                              }))
                            }
                            className={`rounded-xl border py-2 px-3 text-xs font-bold ${
                              method === m
                                ? "border-indigo-500 bg-indigo-50/60 text-indigo-700"
                                : "border-slate-200 bg-white text-slate-700"
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>

                      {method === "Pago móvil" && (
                        <input
                          value={refVal}
                          onChange={(e) =>
                            setRefMap((prev) => ({
                              ...prev,
                              [prod.id]: e.target.value,
                            }))
                          }
                          placeholder="Referencia del pago móvil"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                        />
                      )}

                      <input
                        value={seller}
                        onChange={(e) =>
                          setSellerMap((prev) => ({
                            ...prev,
                            [prod.id]: e.target.value,
                          }))
                        }
                        placeholder="¿Quién hizo la venta?"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                      />

                      <label className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs font-bold text-slate-700 cursor-pointer">
                        <span>
                          📷{" "}
                          {photoName
                            ? `Foto: ${photoName}`
                            : "Tomar foto (opcional)"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setPhotoMap((prev) => ({
                                ...prev,
                                [prod.id]: f.name,
                              }));
                            }
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          onRecordSale(
                            prod.id,
                            units,
                            method,
                            method === "Pago móvil" ? refVal : undefined,
                            seller || username
                          );
                          setRefMap((prev) => ({ ...prev, [prod.id]: "" }));
                          setPhotoMap((prev) => ({ ...prev, [prod.id]: "" }));
                          setSavedNotice(
                            `Guardadas ${units} ventas de ${prod.name}.`
                          );
                        }}
                        className="w-full rounded-xl bg-blue-700 py-3 text-xs font-extrabold uppercase text-white"
                      >
                        GUARDAR {units} {units === 1 ? "VENTA" : "VENTAS"} DE{" "}
                        {prod.name.toUpperCase()}
                      </button>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenHistoryId(isHistoryOpen ? null : prod.id)
                    }
                    className="flex w-full items-center justify-between px-3.5 py-3 text-xs font-extrabold text-slate-800"
                  >
                    <span>🕒 Historial diario ({prod.sales.length})</span>
                    <span>{isHistoryOpen ? "▲" : "▼"}</span>
                  </button>

                  {isHistoryOpen && (
                    <div className="border-t border-slate-100 p-3 space-y-2">
                      {prod.sales.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {s.units} unidad · {s.paymentMethod}
                              {s.reference ? ` · Ref: ${s.reference}` : ""}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {s.timestamp} · {s.seller || "—"}
                            </p>
                          </div>
                          <span className="font-extrabold text-slate-900">
                            {formatMoney(s.incomeUsd, currency, rates)}
                          </span>
                        </div>
                      ))}
                      <div className="pt-2 border-t border-slate-100 text-[11px] font-extrabold text-slate-600">
                        ESTE MES: {soldUnits} UNIDADES ·{" "}
                        {formatMoney(monthRevenue, currency, rates)} · GANANCIA{" "}
                        {formatMoney(monthProfit, currency, rates)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase text-slate-700">
              + AGREGAR MÁS PRODUCTOS
            </h3>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nombre del producto o servicio"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="0.01"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="Precio"
                className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
              <input
                type="number"
                step="0.01"
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
                placeholder="Costo var."
                className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
              <input
                type="number"
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value)}
                placeholder="Prom. mes"
                className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newName.trim()) return;
                onChangeProducts([
                  ...products,
                  {
                    id: `barb-emp-${Date.now()}`,
                    name: newName.trim(),
                    category: "BARBERÍA",
                    priceUsd: Math.max(0, Number(newPrice) || 0),
                    variableCostUsd: Math.max(0, Number(newCost) || 0),
                    monthlyTargetUnits: Math.max(1, Number(newTarget) || 25),
                    sales: [],
                  },
                ]);
                setNewName("");
              }}
              className="w-full rounded-full border border-blue-700 py-2.5 text-xs font-extrabold text-blue-700"
            >
              + AGREGAR MÁS PRODUCTOS
            </button>
          </div>
        </div>
      )}

      {activeTab === "negocio" && (
        <div className="space-y-3 pb-24">
          <NegocioTab
            businessName={businessName}
            onChangeBusinessName={onChangeBusinessName}
            accessCode={accessCode}
            accessLabel="Barbería · Soy empleado"
            username={username}
            currency={currency}
            onChangeCurrency={onChangeCurrency}
            rates={rates}
            products={products}
            totalFixedUsd={totalFixedUsd}
            onLogout={onLogout}
          />
          <div className="px-4">
            <button
              type="button"
              onClick={() => setSavedNotice("Cambios guardados.")}
              className="w-full rounded-2xl bg-blue-700 py-4 text-xs font-extrabold uppercase tracking-wide text-white"
            >
              GUARDAR CAMBIOS
            </button>
          </div>
        </div>
      )}

      {activeTab === "tasas" && (
        <TasasTab
          rates={rates}
          onChangeRates={onChangeRates}
          currency={currency}
          onChangeCurrency={onChangeCurrency}
        />
      )}

      {activeTab === "noticias" && <NoticiasTab />}
    </div>
  );
};