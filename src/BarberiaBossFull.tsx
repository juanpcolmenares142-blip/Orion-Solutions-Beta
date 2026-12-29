import React, { useMemo, useState } from "react";
import {
  CurrencyCode,
  ExchangeRates,
  FixedCosts,
  PaymentMethod,
  ProductItem,
  ServiceItem,
  TabId,
  formatMoney,
} from "./orionEconEngine";
import { NegocioTab } from "./NegocioTab";
import { TasasTab } from "./TasasTab";
import { NoticiasTab } from "./NoticiasTab";

interface BarberiaBossFullProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
  businessCode: string;
  businessName: string;
  onChangeBusinessName: (name: string) => void;
  username: string;
  currency: CurrencyCode;
  onChangeCurrency: (c: CurrencyCode) => void;
  rates: ExchangeRates;
  onChangeRates: (next: Partial<ExchangeRates>) => void;
  fixedCosts: FixedCosts;
  onChangeFixedCosts: (next: FixedCosts) => void;
  products: ProductItem[];
  onChangeProducts: (next: ProductItem[]) => void;
  services: ServiceItem[];
  onChangeServices: (next: ServiceItem[]) => void;
  onRecordSale: (
    productId: string,
    units: number,
    paymentMethod: PaymentMethod,
    reference?: string,
    seller?: string
  ) => void;
  onLogout: () => void;
}

export const BarberiaBossFull: React.FC<BarberiaBossFullProps> = ({
  activeTab,
  onChangeTab,
  businessCode,
  businessName,
  onChangeBusinessName,
  username,
  currency,
  onChangeCurrency,
  rates,
  onChangeRates,
  fixedCosts,
  onChangeFixedCosts,
  products,
  onChangeProducts,
  services,
  onChangeServices,
  onRecordSale,
  onLogout,
}) => {
  const [barberPayMode, setBarberPayMode] = useState<"porcentaje" | "fijo">(
    "porcentaje"
  );
  const [barberSharePct, setBarberSharePct] = useState<number>(40);
  const [reinvestmentPct, setReinvestmentPct] = useState<number>(15);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [showExecutiveReport, setShowExecutiveReport] = useState<boolean>(false);

  const [viewMode, setViewMode] = useState<"lista" | "categorias">("lista");
  const [unitsMap, setUnitsMap] = useState<Record<string, number>>({});
  const [methodMap, setMethodMap] = useState<Record<string, PaymentMethod>>({});
  const [sellerMap, setSellerMap] = useState<Record<string, string>>({});
  const [refMap, setRefMap] = useState<Record<string, string>>({});
  const [photoMap, setPhotoMap] = useState<Record<string, string>>({});
  const [openHistoryId, setOpenHistoryId] = useState<string | null>(null);
  const [newItemName, setNewItemName] = useState<string>("");
  const [newItemPrice, setNewItemPrice] = useState<string>("8");
  const [newItemCost, setNewItemCost] = useState<string>("2");
  const [newItemTarget, setNewItemTarget] = useState<string>("25");

  const [advisorTitle, setAdvisorTitle] = useState<string>("Corte mullet");
  const [advisorPrice, setAdvisorPrice] = useState<number>(7);
  const [advisorCost, setAdvisorCost] = useState<number>(2);
  const [advisorCount, setAdvisorCount] = useState<number>(15);
  const [analyzingAdvisor, setAnalyzingAdvisor] = useState<boolean>(false);
  const [advisorOutput, setAdvisorOutput] = useState<{
    monthlyNetUsd: number;
    plus10NetUsd: number;
    plus10PriceNetUsd: number;
    unitAfterBarberUsd: number;
  } | null>(null);

  const calc = useMemo(() => {
    const totalFixedUsd =
      fixedCosts.alquiler +
      fixedCosts.servicios +
      fixedCosts.nomina +
      fixedCosts.marketing;

    const allSales = products.flatMap((p) => p.sales);
    const totalSoldUnits = allSales.reduce((acc, s) => acc + s.units, 0);
    const totalRevenueUsd = allSales.reduce((acc, s) => acc + s.incomeUsd, 0);
    const totalVarCostSoldUsd = products.reduce(
      (acc, p) =>
        acc + p.sales.reduce((sAcc, s) => sAcc + s.units * p.variableCostUsd, 0),
      0
    );

    const declaredAvgUnits = products.reduce(
      (acc, p) => acc + (p.monthlyTargetUnits || 0),
      0
    );

    const primary = products[0];
    const unitMarginUsd = primary
      ? Math.max(0.01, primary.priceUsd - primary.variableCostUsd)
      : 1;
    const breakEvenUnits = Math.ceil(totalFixedUsd / unitMarginUsd);
    const marginPct =
      primary && primary.priceUsd > 0
        ? Math.round(
            ((primary.priceUsd - primary.variableCostUsd) / primary.priceUsd) *
              100
          )
        : 0;

    const barberCutUsd =
      barberPayMode === "porcentaje"
        ? totalRevenueUsd * (barberSharePct / 100)
        : fixedCosts.nomina;

    const monthlyResultUsd =
      totalRevenueUsd - totalVarCostSoldUsd - totalFixedUsd - barberCutUsd;
    const reinvestmentUsd =
      Math.max(0, monthlyResultUsd) * (reinvestmentPct / 100);

    const fxGapUsd = Number(
      (
        ((totalFixedUsd + totalVarCostSoldUsd) *
          (rates.paraleloToBs - rates.bcvToBs)) /
        Math.max(0.01, rates.bcvToBs)
      ).toFixed(2)
    );

    const objectivePct =
      breakEvenUnits > 0
        ? Math.min(100, Math.round((totalSoldUnits / breakEvenUnits) * 100))
        : 0;

    const empMap = new Map<
      string,
      { seller: string; units: number; salesUsd: number }
    >();
    for (const p of products) {
      for (const s of p.sales) {
        const key = (s.seller || "Sin asignar").trim();
        const prev = empMap.get(key) ?? {
          seller: key,
          units: 0,
          salesUsd: 0,
        };
        empMap.set(key, {
          seller: key,
          units: prev.units + s.units,
          salesUsd: prev.salesUsd + s.incomeUsd,
        });
      }
    }
    const employeeRows = Array.from(empMap.values()).sort(
      (a, b) => b.units - a.units
    );

    return {
      totalFixedUsd,
      totalSoldUnits,
      totalRevenueUsd,
      totalVarCostSoldUsd,
      declaredAvgUnits,
      breakEvenUnits,
      marginPct,
      barberCutUsd,
      monthlyResultUsd,
      reinvestmentUsd,
      fxGapUsd,
      objectivePct,
      employeeRows,
    };
  }, [
    fixedCosts,
    products,
    barberPayMode,
    barberSharePct,
    reinvestmentPct,
    rates,
  ]);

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

  const handleRunAdvisorAnalysis = () => {
    setAnalyzingAdvisor(true);
    setTimeout(() => {
      const unitCm = advisorPrice - advisorCost;
      const unitAfterBarber = unitCm * (1 - barberSharePct / 100);
      const baseNet = unitAfterBarber * advisorCount - calc.totalFixedUsd;
      const plus10ClientsNet =
        unitAfterBarber * (advisorCount * 1.1) - calc.totalFixedUsd;
      const plus10PriceNet =
        (advisorPrice * 1.1 - advisorCost) *
          (1 - barberSharePct / 100) *
          advisorCount -
        calc.totalFixedUsd;

      setAdvisorOutput({
        monthlyNetUsd: baseNet,
        plus10NetUsd: plus10ClientsNet,
        plus10PriceNetUsd: plus10PriceNet,
        unitAfterBarberUsd: unitAfterBarber,
      });
      setAnalyzingAdvisor(false);
    }, 300);
  };

  return (
    <div className="space-y-4">
      {savedBanner && (
        <div className="mx-4 mt-3 rounded-2xl bg-blue-50 border border-blue-200 px-4 py-2.5 text-xs font-extrabold text-blue-700">
          {savedBanner}
        </div>
      )}

      {activeTab === "camino" &&
        (showExecutiveReport ? (
          <div className="p-4 space-y-4">
            <button
              type="button"
              onClick={() => setShowExecutiveReport(false)}
              className="text-sm font-extrabold text-slate-900"
            >
              ← Reporte ejecutivo
            </button>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-base font-extrabold text-slate-900">
                {businessName}
              </p>
              <p className="text-xs text-slate-500">
                Barbería · Jefe del negocio · {products.length} productos
                registrados
              </p>
            </div>

            <CurrencyBar />

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-[10px] font-extrabold uppercase text-slate-500">
                  PUNTO DE EQUILIBRIO
                </p>
                <p className="text-xl font-extrabold text-blue-700 mt-1">
                  {calc.breakEvenUnits} uds
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-[10px] font-extrabold uppercase text-slate-500">
                  MARGEN DE GANANCIA
                </p>
                <p className="text-xl font-extrabold text-blue-700 mt-1">
                  {calc.marginPct}%
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-[10px] font-extrabold uppercase text-slate-500">
                  COSTOS FIJOS
                </p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">
                  {formatMoney(calc.totalFixedUsd, currency, rates)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-[10px] font-extrabold uppercase text-slate-500">
                  RESULTADO DEL MES
                </p>
                <p
                  className={`text-xl font-extrabold mt-1 ${
                    calc.monthlyResultUsd >= 0
                      ? "text-emerald-700"
                      : "text-orange-600"
                  }`}
                >
                  {formatMoney(calc.monthlyResultUsd, currency, rates)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
              <p className="text-xs font-extrabold text-slate-800">
                ⇄ Brecha cambiaria:{" "}
                <span className="text-orange-600">
                  {formatMoney(calc.fxGapUsd, currency, rates)}
                </span>
              </p>
              <p className="text-xs text-slate-500">
                {calc.fxGapUsd < 0
                  ? "Pérdida: pagas tus costos a una tasa más alta que la de tus ventas."
                  : "Tus costos y ventas mantienen relación cambiaria estable."}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                👥 Rendimiento por empleado (este mes)
              </h3>
              {calc.employeeRows.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aún no hay ventas registradas por empleados este mes.
                </p>
              ) : (
                <div className="space-y-2">
                  {calc.employeeRows.map((emp) => {
                    const barberCut = emp.salesUsd * (barberSharePct / 100);
                    return (
                      <div
                        key={emp.seller}
                        className="rounded-xl bg-slate-50 p-3 space-y-1"
                      >
                        <div className="flex justify-between text-xs font-extrabold">
                          <span className="text-slate-900">{emp.seller}</span>
                          <span className="text-blue-700">{emp.units} uds</span>
                        </div>
                        <p className="text-xs text-slate-600">
                          Ventas: {formatMoney(emp.salesUsd, currency, rates)} ·
                          Le corresponde:{" "}
                          <span className="font-bold text-slate-900">
                            {formatMoney(barberCut, currency, rates)} (
                            {barberSharePct}%)
                          </span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
              <p className="text-xs text-slate-600 pt-1 border-t border-slate-100">
                Reinversión declarada: {reinvestmentPct}% de tu ganancia (
                {formatMoney(calc.reinvestmentUsd, currency, rates)}).
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowExecutiveReport(false);
                onChangeTab("productos");
              }}
              className="w-full rounded-full bg-slate-900 py-3.5 text-xs font-extrabold uppercase tracking-wide text-white"
            >
              ⇄ AGREGAR OTRO PRODUCTO
            </button>

            <a
              href="tel:04245620823"
              className="flex items-center justify-center w-full rounded-full bg-blue-700 py-3.5 text-xs font-extrabold uppercase tracking-wide text-white"
            >
              📞 AGENDAR ASESOR · 0424-5620823
            </a>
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
                    • {calc.totalSoldUnits}
                  </p>
                  <p className="text-[10px] font-extrabold uppercase text-slate-500 mt-1">
                    VENTAS REGISTRADAS ESTE MES
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
                  <p className="text-xl font-extrabold text-slate-900">
                    🔥 {calc.declaredAvgUnits}
                  </p>
                  <p className="text-[10px] font-extrabold uppercase text-slate-500 mt-1">
                    PROMEDIO DECLARADO DEL MES
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5">
                <p className="text-xl font-extrabold text-slate-900">
                  ◎ {calc.objectivePct}%
                </p>
                <p className="text-[10px] font-extrabold uppercase text-slate-500 mt-1">
                  DE TU OBJETIVO ({calc.breakEvenUnits} VENTAS)
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-[10px] font-extrabold uppercase text-slate-500">
                  VENTAS POR PRODUCTO (REGISTRADAS / PROMEDIO)
                </p>
                <div className="space-y-1.5">
                  {products.map((prod) => {
                    const sold = prod.sales.reduce((a, s) => a + s.units, 0);
                    return (
                      <div
                        key={prod.id}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold text-slate-700">
                          {prod.name}
                        </span>
                        <span className="font-bold">
                          <span className="text-blue-700">{sold}</span>
                          <span className="text-slate-400">
                            {" "}
                            / {prod.monthlyTargetUnits || 25}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="text-[10px] font-extrabold uppercase text-slate-500">
                  SALUD FINANCIERA
                </p>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-slate-900 transition-all"
                    style={{ width: `${Math.max(5, calc.objectivePct)}%` }}
                  />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                Costos fijos de la barbería
              </h3>
              {(
                [
                  ["alquiler", "Alquiler"],
                  ["servicios", "Servicios"],
                  ["nomina", "Nómina"],
                  ["marketing", "Marketing"],
                ] as [keyof FixedCosts, string][]
              ).map(([key, label]) => (
                <div
                  key={key}
                  className="flex items-center justify-between text-xs py-1"
                >
                  <span className="font-semibold text-slate-700">{label}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeFixedCosts({
                          ...fixedCosts,
                          [key]: Math.max(0, fixedCosts[key] - 10),
                        })
                      }
                      className="h-7 w-7 rounded-full border border-slate-300 font-bold"
                    >
                      −
                    </button>
                    <span className="w-20 text-center font-extrabold">
                      {formatMoney(fixedCosts[key], currency, rates)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeFixedCosts({
                          ...fixedCosts,
                          [key]: fixedCosts[key] + 10,
                        })
                      }
                      className="h-7 w-7 rounded-full border border-slate-300 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => setShowExecutiveReport(true)}
                className="w-full rounded-full bg-blue-700 py-3.5 text-xs font-extrabold uppercase tracking-wide text-white mt-2"
              >
                VER REPORTE EJECUTIVO
              </button>
            </section>
          </div>
        ))}

      {activeTab === "productos" && (
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900">
              Mis productos
            </h2>
            <div className="flex rounded-full bg-slate-100 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode("lista")}
                className={`px-3 py-1 rounded-full ${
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
                className={`px-3 py-1 rounded-full ${
                  viewMode === "categorias"
                    ? "bg-blue-700 text-white"
                    : "text-slate-700"
                }`}
              >
                Por categorías
              </button>
            </div>
          </div>

          <CurrencyBar />

          {products.map((prod) => {
            const units = unitsMap[prod.id] ?? 1;
            const method = methodMap[prod.id] ?? "Punto";
            const seller = sellerMap[prod.id] ?? "";
            const refVal = refMap[prod.id] ?? "";
            const photoName = photoMap[prod.id] ?? "";
            const soldUnits = prod.sales.reduce((acc, s) => acc + s.units, 0);
            const unitMargin = prod.priceUsd - prod.variableCostUsd;
            const marginPctItem =
              prod.priceUsd > 0
                ? Math.round((unitMargin / prod.priceUsd) * 100)
                : 0;
            const monthRevenueUsd = prod.sales.reduce(
              (acc, s) => acc + s.incomeUsd,
              0
            );
            const monthProfitUsd = prod.sales.reduce(
              (acc, s) => acc + s.profitUsd,
              0
            );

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
                  {formatMoney(unitMargin, currency, rates)} ({marginPctItem}%)
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800">
                      📋 Registrar venta
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setUnitsMap((prev) => ({
                            ...prev,
                            [prod.id]: Math.max(1, (prev[prod.id] ?? 1) - 1),
                          }))
                        }
                        className="h-8 w-8 rounded-full border border-slate-300 font-bold"
                      >
                        −
                      </button>
                      <span className="text-xs font-extrabold">{units}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setUnitsMap((prev) => ({
                            ...prev,
                            [prod.id]: (prev[prod.id] ?? 1) + 1,
                          }))
                        }
                        className="h-8 w-8 rounded-full border border-slate-300 font-bold"
                      >
                        +
                      </button>
                    </div>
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
                          setMethodMap((prev) => ({ ...prev, [prod.id]: m }))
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

                  <label className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-xs font-bold text-slate-700 cursor-pointer">
                    <span>
                      📷{" "}
                      {photoName ? `Foto: ${photoName}` : "Tomar foto (opcional)"}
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
                    }}
                    className="w-full rounded-xl bg-blue-700 py-3 text-xs font-extrabold uppercase text-white"
                  >
                    GUARDAR {units} {units === 1 ? "VENTA" : "VENTAS"} DE{" "}
                    {prod.name.toUpperCase()}
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenHistoryId(
                        openHistoryId === prod.id ? null : prod.id
                      )
                    }
                    className="flex w-full items-center justify-between text-xs font-extrabold text-slate-800"
                  >
                    <span>🕒 Historial diario ({prod.sales.length})</span>
                    <span>{openHistoryId === prod.id ? "▲" : "▼"}</span>
                  </button>

                  {openHistoryId === prod.id && (
                    <div className="space-y-2 pt-1">
                      {prod.sales.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-800">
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
                        {formatMoney(monthRevenueUsd, currency, rates)} ·
                        GANANCIA{" "}
                        {formatMoney(monthProfitUsd, currency, rates)}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onChangeProducts(
                      products.filter((item) => item.id !== prod.id)
                    )
                  }
                  className="w-full rounded-xl border border-red-200 bg-red-50/40 py-2.5 text-xs font-extrabold text-red-600"
                >
                  🗑 Eliminar producto
                </button>
              </div>
            );
          })}

          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase text-slate-700">
              + AGREGAR CORTE O PRODUCTO
            </h3>
            <input
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="Ej: Corte degradado sencillo"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="0.01"
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
                placeholder="Precio"
                className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
              <input
                type="number"
                step="0.01"
                value={newItemCost}
                onChange={(e) => setNewItemCost(e.target.value)}
                placeholder="Costo var."
                className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
              <input
                type="number"
                value={newItemTarget}
                onChange={(e) => setNewItemTarget(e.target.value)}
                placeholder="Prom. mes"
                className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newItemName.trim()) return;
                onChangeProducts([
                  ...products,
                  {
                    id: `barb-${Date.now()}`,
                    name: newItemName.trim(),
                    category: "BARBERÍA",
                    priceUsd: Math.max(0, Number(newItemPrice) || 0),
                    variableCostUsd: Math.max(0, Number(newItemCost) || 0),
                    monthlyTargetUnits: Math.max(1, Number(newItemTarget) || 25),
                    sales: [],
                  },
                ]);
                setNewItemName("");
              }}
              className="w-full rounded-full border border-blue-700 py-2.5 text-xs font-extrabold text-blue-700"
            >
              AÑADIR PRODUCTO
            </button>
          </div>
        </div>
      )}

      {activeTab === "asesor" && (
        <div className="p-4 space-y-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-extrabold text-slate-900">
              Asesor de servicios
            </h2>
            <p className="text-xs text-slate-500">
              Escribe el precio y el costo de cada servicio en $. Proyecta tus
              ganancias sin costo de IA.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <input
              value={advisorTitle}
              onChange={(e) => setAdvisorTitle(e.target.value)}
              placeholder="Servicio 1 (ej: Corte clásico)"
              className="w-full rounded-xl border-2 border-indigo-500 px-3 py-2 text-sm font-bold"
            />
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="font-bold text-slate-600">Precio ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={advisorPrice}
                  onChange={(e) =>
                    setAdvisorPrice(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600">Costo ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={advisorCost}
                  onChange={(e) =>
                    setAdvisorCost(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-slate-600">Al mes</label>
                <input
                  type="number"
                  value={advisorCount}
                  onChange={(e) =>
                    setAdvisorCount(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 font-bold"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onChangeServices([
                ...services,
                {
                  id: `srv-${Date.now()}`,
                  name: advisorTitle || "Servicio",
                  priceUsd: advisorPrice,
                  costUsd: advisorCost,
                  monthlyCount: advisorCount,
                },
              ])
            }
            className="w-full rounded-xl border border-indigo-200 bg-white py-3 text-xs font-bold text-indigo-700"
          >
            + Agregar servicio
          </button>

          <button
            type="button"
            onClick={handleRunAdvisorAnalysis}
            className="w-full rounded-2xl bg-indigo-500 py-4 text-xs font-extrabold uppercase tracking-wide text-white"
          >
            {analyzingAdvisor
              ? "↻ ANALIZANDO..."
              : "✨ GENERAR PROYECCIÓN Y CONSEJOS"}
          </button>

          {advisorOutput && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 text-xs leading-relaxed text-slate-800">
              <p>
                • Como vas:{" "}
                {advisorOutput.monthlyNetUsd >= 0
                  ? `ganarías ${formatMoney(
                      advisorOutput.monthlyNetUsd,
                      currency,
                      rates
                    )} al mes`
                  : `perderías ${formatMoney(
                      Math.abs(advisorOutput.monthlyNetUsd),
                      currency,
                      rates
                    )} al mes`}{" "}
                después de pagar al barbero y gastos del local.
              </p>
              <p>
                • Con 10% más citas:{" "}
                {formatMoney(advisorOutput.plus10NetUsd, currency, rates)} al
                mes.
              </p>
              <p>
                • Subiendo 10% el precio:{" "}
                {formatMoney(advisorOutput.plus10PriceNetUsd, currency, rates)}{" "}
                al mes · Neto por corte tras barbero:{" "}
                {formatMoney(advisorOutput.unitAfterBarberUsd, currency, rates)}.
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === "negocio" && (
        <div className="space-y-4">
          <NegocioTab
            businessName={businessName}
            onChangeBusinessName={onChangeBusinessName}
            accessCode={businessCode}
            accessLabel="Barbería · Soy el jefe"
            username={username}
            currency={currency}
            onChangeCurrency={onChangeCurrency}
            rates={rates}
            products={products}
            totalFixedUsd={calc.totalFixedUsd}
            onLogout={onLogout}
          />

          <div className="px-4 pb-24 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <p className="text-xs font-extrabold text-slate-900">
                Pago a tus barberos
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBarberPayMode("fijo")}
                  className={`rounded-xl border py-2 text-xs font-bold ${
                    barberPayMode === "fijo"
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-700"
                  }`}
                >
                  Sueldo fijo
                </button>
                <button
                  type="button"
                  onClick={() => setBarberPayMode("porcentaje")}
                  className={`rounded-xl border py-2 text-xs font-bold ${
                    barberPayMode === "porcentaje"
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-700"
                  }`}
                >
                  Por porcentaje
                </button>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="font-semibold text-slate-700">
                  Porcentaje del barbero (5% a 80%)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setBarberSharePct((v) => Math.max(5, v - 5))
                    }
                    className="h-8 w-8 rounded-full border border-slate-300 font-bold"
                  >
                    −
                  </button>
                  <span className="w-12 text-center font-extrabold">
                    {barberSharePct}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setBarberSharePct((v) => Math.min(80, v + 5))
                    }
                    className="h-8 w-8 rounded-full border border-slate-300 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  Reinversión en barbería (%)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setReinvestmentPct((v) => Math.max(0, v - 5))
                    }
                    className="h-8 w-8 rounded-full border border-slate-300 font-bold"
                  >
                    −
                  </button>
                  <span className="w-12 text-center font-extrabold">
                    {reinvestmentPct}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setReinvestmentPct((v) => Math.min(90, v + 5))
                    }
                    className="h-8 w-8 rounded-full border border-slate-300 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSavedBanner("Cambios de barbería guardados.")
                }
                className="w-full rounded-xl bg-blue-700 py-3 text-xs font-extrabold uppercase text-white"
              >
                GUARDAR CAMBIOS
              </button>
            </div>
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