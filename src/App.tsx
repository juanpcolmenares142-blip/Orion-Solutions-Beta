import React, { useMemo, useState } from "react";
import {
  ACCESS_DIRECTORY,
  CurrencyCode,
  PaymentMethod,
  TabId,
  formatMoney,
  resolveAccessProfile,
} from "./orionEconEngine";
import { useOrionMultiTenantEngine } from "./orionMultiTenant";
import { EmployeeCaminoView } from "./EmployeeCaminoView";
import { BarberiaBossFull } from "./BarberiaBossFull";
import { BarberiaEmployeeFull } from "./BarberiaEmployeeFull";
import { OwnerAdminPanel } from "./OwnerAdminPanel";
import { NegocioTab } from "./NegocioTab";
import { TasasTab } from "./TasasTab";
import { NoticiasTab } from "./NoticiasTab";

const OWNER_CODE = "777777";

const BOSS_TABS: { id: TabId; label: string }[] = [
  { id: "camino", label: "CAMINO" },
  { id: "productos", label: "PRODUCTOS" },
  { id: "asesor", label: "ASESOR" },
  { id: "negocio", label: "NEGOCIO" },
  { id: "tasas", label: "TASAS" },
  { id: "noticias", label: "NOTICIAS" },
];

const EMPLOYEE_TABS: { id: TabId; label: string }[] = [
  { id: "camino", label: "CAMINO" },
  { id: "productos", label: "PRODUCTOS" },
  { id: "negocio", label: "NEGOCIO" },
  { id: "tasas", label: "TASAS" },
  { id: "noticias", label: "NOTICIAS" },
];

const QUICK_CODES = [
  "200100",
  "200101",
  "200102",
  "200103",
  "200104",
  "200105",
  "200200",
  "200300",
  "200400",
  "200500",
  "100100",
  "100300",
  "100301",
  "777777",
];

function isBarberiaCode(code: string): boolean {
  const num = Number(code.trim());
  return !Number.isNaN(num) && num >= 100000 && num < 200000;
}

export default function App() {
  const engine = useOrionMultiTenantEngine();
  const {
    profile,
    accessCode,
    setAccessCode,
    username,
    setUsername,
    usernamesByCode,
    passwordsByCode,
    disabledCodes,
    applyDisabledChanges,
    resetAccountCompletely,
    businessName,
    setBusinessName,
    rates,
    setRates,
    currency,
    setCurrency,
    activeTab,
    setActiveTab,
    fixedCosts,
    setFixedCosts,
    products,
    setProducts,
    services,
    setServices,
    recordSale,
    metrics,
  } = engine;

  const [screen, setScreen] = useState<
    "welcome" | "auth" | "owner_login" | "owner_panel" | "app"
  >("welcome");

  const [loginPassword, setLoginPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [ownerName, setOwnerName] = useState("Dueño");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [ownerError, setOwnerError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<"lista" | "categorias">("lista");
  const [saleUnits, setSaleUnits] = useState<Record<string, number>>({});
  const [saleMethod, setSaleMethod] = useState<Record<string, PaymentMethod>>({});
  const [saleReference, setSaleReference] = useState<Record<string, string>>({});
  const [saleSeller, setSaleSeller] = useState<Record<string, string>>({});
  const [salePhotoName, setSalePhotoName] = useState<Record<string, string>>({});
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>(
    {}
  );
  const [newProductName, setNewProductName] = useState("");
  const [newProductCategory, setNewProductCategory] = useState("General");
  const [newProductPrice, setNewProductPrice] = useState("6");
  const [newProductCost, setNewProductCost] = useState("2");

  const [advisorReport, setAdvisorReport] = useState<string | null>(null);

  const cleanCode = accessCode.trim();
  const isEmployeeView = profile.role === "employee";
  const isBarberia = isBarberiaCode(cleanCode);

  const handleSelectCode = (code: string) => {
    setAuthError(null);
    const trimmed = code.trim();
    setAccessCode(trimmed);
    const preset = ACCESS_DIRECTORY[trimmed];
    if (preset) {
      setUsername(usernamesByCode[trimmed] || preset.defaultUsername);
      if (!isBarberiaCode(trimmed) && preset.businessName) {
        setBusinessName(preset.businessName);
      }
    }
  };

  const handleProceedFromAuth = () => {
    setAuthError(null);
    if (cleanCode === OWNER_CODE) {
      setOwnerError(null);
      setScreen("owner_login");
      return;
    }

    if (disabledCodes[cleanCode]) {
      setAuthError(
        "Esta cuenta está desactivada. Contacta al dueño de la app."
      );
      return;
    }

    const savedPass = passwordsByCode[cleanCode];
    if (savedPass && loginPassword !== savedPass) {
      setAuthError("Contraseña incorrecta para este código de acceso.");
      return;
    }

    setActiveTab("camino");
    setScreen("app");
  };

  const handleOwnerLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim()) {
      setOwnerError("Escribe el nombre del dueño.");
      return;
    }
    if (ownerPassword.trim().length < 6) {
      setOwnerError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    setOwnerError(null);
    setScreen("owner_panel");
  };

  const CurrencySwitcher = () => (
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
          onClick={() => setCurrency(code)}
          className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
            currency === code ? "bg-blue-700 text-white" : "text-slate-700"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );

  const buildViabilityMessage = (extraServiceNetUsd = 0) => {
    const netResultUsd = metrics.monthlyResultUsd + extraServiceNetUsd;
    const eqGapText =
      metrics.remainingUnitsToBreakEven > 0
        ? `Te faltan ${metrics.remainingUnitsToBreakEven} unidades para alcanzar el punto de equilibrio (Q* = ${metrics.breakEvenUnits} uds, ingreso de equilibrio ${formatMoney(metrics.breakEvenRevenueUsd, currency, rates)}).`
        : `Ya superaste el punto de equilibrio (Q* = ${metrics.breakEvenUnits} uds) con ${metrics.totalUnitsSold} unidades vendidas.`;

    const profitGapText =
      metrics.remainingUnitsToProfit > 0
        ? `Para lograr rentabilidad objetivo (+20% sobre costos fijos), necesitas vender ${metrics.profitableUnitsNeeded} unidades en total (te faltan ${metrics.remainingUnitsToProfit} unidades).`
        : `Ya cubriste el umbral de rentabilidad objetivo (${metrics.profitableUnitsNeeded} unidades).`;

    const econNote = `Margen de contribución ponderado: ${formatMoney(metrics.weightedContributionMarginUsd, currency, rates)}/ud · Brecha cambiaria BCV vs Binance: ${metrics.fxSpreadPct}% · Proyección OLS (30d): ${metrics.ols.projectedTotal} uds (${metrics.ols.method}).`;

    const statusLine =
      netResultUsd >= 0
        ? `Resultado estimado en positivo: ${formatMoney(netResultUsd, currency, rates)}.`
        : `Como vas: perderías ${formatMoney(Math.abs(netResultUsd), currency, rates)} al mes si no alcanzas el volumen requerido.`;

    return `${statusLine} ${eqGapText} ${profitGapText} ${econNote}`;
  };

  const teamSalesSummary = useMemo(() => {
    const map = new Map<
      string,
      { seller: string; units: number; revenueUsd: number }
    >();
    for (const prod of products) {
      for (const sale of prod.sales) {
        const key = (sale.seller || "Sin asignar").trim();
        const prev = map.get(key) ?? {
          seller: key,
          units: 0,
          revenueUsd: 0,
        };
        map.set(key, {
          seller: key,
          units: prev.units + sale.units,
          revenueUsd: prev.revenueUsd + sale.incomeUsd,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.units - a.units);
  }, [products]);

  if (screen === "welcome") {
    return (
      <main className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 max-w-md mx-auto">
        <div className="pt-8 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700">
            <span>ORION SOLUTIONS</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 leading-tight">
            Diagnostica tu negocio jugando
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Costos, precios, punto de equilibrio y rentabilidad calculados con
            microeconomía y econometría, en bolívares o dólares.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setScreen("auth")}
          className="w-full rounded-full bg-blue-700 py-4 text-sm font-extrabold uppercase tracking-wide text-white shadow-sm active:scale-[0.99]"
        >
          COMENZAR
        </button>
      </main>
    );
  }

  if (screen === "owner_login") {
    return (
      <main className="min-h-screen bg-slate-50 p-6 max-w-md mx-auto space-y-5">
        <button
          type="button"
          onClick={() => setScreen("auth")}
          className="text-xs font-bold text-blue-700"
        >
          ← Volver al acceso
        </button>

        <div className="space-y-1">
          <span className="inline-block rounded-full bg-blue-50 px-3 py-0.5 text-[10px] font-extrabold text-blue-700">
            ADMINISTRACIÓN · 777777
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Panel del dueño
          </h1>
          <p className="text-xs text-slate-500">
            Ingresa tu nombre y contraseña (mínimo 6 caracteres) para gestionar
            las cuentas de la app.
          </p>
        </div>

        <form
          onSubmit={handleOwnerLoginSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4"
        >
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600">
              Código de administrador
            </label>
            <input
              value={OWNER_CODE}
              readOnly
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-extrabold text-blue-700"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600">
              Nombre del dueño
            </label>
            <input
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Tu nombre"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600">
              Contraseña
            </label>
            <input
              type="password"
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
          </div>

          {ownerError && (
            <p className="text-xs font-bold text-red-600">{ownerError}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-full bg-blue-700 py-3.5 text-xs font-extrabold uppercase tracking-wide text-white"
          >
            ENTRAR AL PANEL DEL DUEÑO
          </button>
        </form>
      </main>
    );
  }

  if (screen === "owner_panel") {
    return (
      <OwnerAdminPanel
        usernamesByCode={usernamesByCode}
        disabledCodes={disabledCodes}
        onSaveDisabledMap={applyDisabledChanges}
        onResetAccount={resetAccountCompletely}
        onRefreshList={() => setScreen("owner_panel")}
        onExit={() => {
          setOwnerPassword("");
          setScreen("welcome");
        }}
      />
    );
  }

  if (screen === "auth") {
    return (
      <main className="min-h-screen bg-slate-50 p-6 max-w-md mx-auto space-y-5 pb-12">
        <button
          type="button"
          onClick={() => setScreen("welcome")}
          className="text-xs font-bold text-blue-700"
        >
          ← Volver
        </button>

        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-slate-900">Tu acceso</h2>
          <p className="text-xs text-slate-500">
            Compra y venta (200100–200500 / 200101–200105), Barbería
            (100100–100505) o Panel del dueño (777777).
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600">
              Nombre de usuario
            </label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600">
              Código de acceso
            </label>
            <input
              value={accessCode}
              onChange={(e) => handleSelectCode(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold text-blue-700"
            />
            <p className="text-[11px] font-semibold text-blue-700">
              {cleanCode === OWNER_CODE
                ? "Administrador · Panel del dueño"
                : `${
                    isBarberia ? "Barbería" : "Venta de productos al menor"
                  } · ${
                    isEmployeeView ? "Soy empleado" : "Soy el jefe"
                  } · Negocio ${profile.businessCode}`}
            </p>
          </div>

          {passwordsByCode[cleanCode] && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">
                Contraseña de la cuenta
              </label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
          )}

          <div className="space-y-2">
            <p className="text-[10px] font-extrabold uppercase text-slate-500">
              Atajos rápidos de códigos
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CODES.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSelectCode(code)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                    cleanCode === code
                      ? "bg-blue-700 text-white border-blue-700"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600">
              Nombre de tu negocio
            </label>
            <input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold"
            />
          </div>

          {authError && (
            <p className="text-xs font-bold text-red-600">{authError}</p>
          )}
        </div>

        <button
          type="button"
          onClick={handleProceedFromAuth}
          className="w-full rounded-full bg-blue-700 py-4 text-sm font-extrabold uppercase tracking-wide text-white"
        >
          IR A MI CAMINO
        </button>
      </main>
    );
  }

  if (isBarberia && !isEmployeeView) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 max-w-md mx-auto relative pb-20">
        <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
              BARBERIA · {cleanCode}
            </p>
            <h1 className="text-base font-extrabold text-slate-900">
              {businessName}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setScreen("auth")}
            className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700"
          >
            {username}
          </button>
        </header>

        <BarberiaBossFull
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          businessCode={cleanCode}
          businessName={businessName}
          onChangeBusinessName={setBusinessName}
          username={username}
          currency={currency}
          onChangeCurrency={setCurrency}
          rates={rates}
          onChangeRates={setRates}
          fixedCosts={fixedCosts}
          onChangeFixedCosts={setFixedCosts}
          products={products}
          onChangeProducts={setProducts}
          services={services}
          onChangeServices={setServices}
          onRecordSale={recordSale}
          onLogout={() => setScreen("welcome")}
        />

        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-200 grid grid-cols-6 py-2 px-1 z-20">
          {BOSS_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-col items-center justify-center py-1 rounded-lg text-[9px] font-extrabold tracking-tight transition ${
                  active ? "text-blue-700 bg-blue-50" : "text-slate-500"
                }`}
              >
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    );
  }

  if (isBarberia && isEmployeeView) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 max-w-md mx-auto relative pb-20">
        <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
              BARBERIA · {cleanCode}
            </p>
            <h1 className="text-base font-extrabold text-slate-900">
              {businessName}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setScreen("auth")}
            className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700"
          >
            {username}
          </button>
        </header>

        <BarberiaEmployeeFull
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          accessCode={cleanCode}
          businessName={businessName}
          onChangeBusinessName={setBusinessName}
          username={username}
          currency={currency}
          onChangeCurrency={setCurrency}
          rates={rates}
          onChangeRates={setRates}
          products={products}
          onChangeProducts={setProducts}
          totalFixedUsd={metrics.totalFixedUsd}
          breakEvenUnits={metrics.breakEvenUnits}
          onRecordSale={recordSale}
          onLogout={() => setScreen("welcome")}
        />

        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-200 grid grid-cols-5 py-2 px-1 z-20">
          {EMPLOYEE_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-col items-center justify-center py-1 rounded-lg text-[9px] font-extrabold tracking-tight transition ${
                  active ? "text-blue-700 bg-blue-50" : "text-slate-500"
                }`}
              >
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    );
  }

  const addProduct = () => {
    const price = Number(newProductPrice);
    const cost = Number(newProductCost);
    if (!newProductName.trim() || Number.isNaN(price) || Number.isNaN(cost)) {
      return;
    }
    setProducts((prev) => [
      ...prev,
      {
        id: `${profile.businessCode}-prod-${Date.now()}`,
        name: newProductName.trim(),
        category: newProductCategory.trim() || "General",
        priceUsd: Math.max(0, price),
        variableCostUsd: Math.max(0, cost),
        monthlyTargetUnits: metrics.breakEvenUnits || 30,
        sales: [],
      },
    ]);
    setNewProductName("");
  };

  const generateAdvisorProjection = () => {
    const monthlyServiceNet = services.reduce(
      (acc, s) => acc + (s.priceUsd - s.costUsd) * s.monthlyCount,
      0
    );
    setAdvisorReport(buildViabilityMessage(monthlyServiceNet));
  };

  const visibleTabs = isEmployeeView ? EMPLOYEE_TABS : BOSS_TABS;

  const totalObjectiveUnits = products.reduce(
    (acc, p) => acc + (p.monthlyTargetUnits || 30),
    0
  );
  const remainingUnitsForEmployee = Math.max(
    0,
    totalObjectiveUnits - metrics.totalUnitsSold
  );
  const avgPriceUsd =
    products.length > 0
      ? products.reduce((acc, p) => acc + p.priceUsd, 0) / products.length
      : 0;
  const remainingMoneyForEmployeeUsd = remainingUnitsForEmployee * avgPriceUsd;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 max-w-md mx-auto relative">
      <header className="sticky top-0 z-10 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
            ORION SOLUTIONS · {cleanCode}
          </p>
          <h1 className="text-base font-extrabold text-slate-900">
            {businessName}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setScreen("auth")}
          className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700"
        >
          {username}
        </button>
      </header>

      <div className="pb-24">
        {activeTab === "camino" &&
          (isEmployeeView ? (
            <EmployeeCaminoView
              businessName={businessName}
              products={products}
              currency={currency}
              onChangeCurrency={setCurrency}
              rates={rates}
              totalUnitsSold={metrics.totalUnitsSold}
              objectiveUnits={totalObjectiveUnits}
              remainingUnits={remainingUnitsForEmployee}
              remainingMoneyUsd={remainingMoneyForEmployeeUsd}
              declaredAverage={totalObjectiveUnits}
              healthPct={metrics.objectivePct}
            />
          ) : (
            <div className="p-4 space-y-4">
              <CurrencySwitcher />

              <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold uppercase text-slate-900">
                    {businessName}
                  </h2>
                  <span className="text-xs font-extrabold text-blue-700">
                    {metrics.objectivePct}% del equilibrio
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-slate-500">Ventas registradas</p>
                    <p className="font-extrabold text-slate-900">
                      {formatMoney(metrics.totalRevenueUsd, currency, rates)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5">
                    <p className="text-slate-500">Equilibrio vs Rentabilidad</p>
                    <p className="font-extrabold text-slate-900">
                      {metrics.totalUnitsSold} / {metrics.breakEvenUnits} eq ·{" "}
                      {metrics.profitableUnitsNeeded} rent
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed rounded-xl bg-blue-50 text-slate-800 p-3 font-medium">
                  {buildViabilityMessage(0)}
                </p>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-slate-600">
                    <span>SALUD FINANCIERA (Q / Q*)</span>
                    <span>{metrics.objectivePct}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-blue-700 transition-all"
                      style={{ width: `${metrics.objectivePct}%` }}
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Paso 1 · Tus Costos Fijos (FC)
                  </h3>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    ✓ {formatMoney(metrics.totalFixedUsd, currency, rates)}
                  </span>
                </div>

                {(
                  [
                    ["alquiler", "Alquiler"],
                    ["servicios", "Servicios"],
                    ["nomina", "Nómina"],
                    ["marketing", "Marketing"],
                  ] as [keyof typeof fixedCosts, string][]
                ).map(([key, label]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 py-1"
                  >
                    <span className="text-xs font-semibold text-slate-700">
                      {label}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFixedCosts((prev) => ({
                            ...prev,
                            [key]: Math.max(0, prev[key] - 10),
                          }))
                        }
                        className="h-7 w-7 rounded-full border border-slate-300 text-xs font-bold"
                      >
                        −
                      </button>
                      <span className="w-20 text-center text-xs font-extrabold">
                        {formatMoney(fixedCosts[key], currency, rates)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFixedCosts((prev) => ({
                            ...prev,
                            [key]: prev[key] + 10,
                          }))
                        }
                        className="h-7 w-7 rounded-full border border-slate-300 text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Reporte ejecutivo (Microeconomía & OLS)
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[10px] font-bold text-slate-500">
                      PUNTO DE EQUILIBRIO (Q*)
                    </p>
                    <p className="text-base font-extrabold text-slate-900">
                      {metrics.breakEvenUnits} uds
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[10px] font-bold text-slate-500">
                      VENTAS PARA RENTABILIDAD
                    </p>
                    <p className="text-base font-extrabold text-blue-700">
                      {metrics.profitableUnitsNeeded} uds
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[10px] font-bold text-slate-500">
                      RESULTADO DEL MES
                    </p>
                    <p
                      className={`text-base font-extrabold ${
                        metrics.monthlyResultUsd >= 0
                          ? "text-emerald-700"
                          : "text-orange-600"
                      }`}
                    >
                      {formatMoney(metrics.monthlyResultUsd, currency, rates)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[10px] font-bold text-slate-500">
                      BRECHA CAMBIARIA
                    </p>
                    <p className="text-base font-extrabold text-slate-900">
                      {metrics.fxSpreadPct}% (
                      {formatMoney(metrics.fxGapUsd, currency, rates)})
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("asesor")}
                  className="w-full rounded-full bg-blue-700 py-3 text-xs font-extrabold uppercase text-white"
                >
                  VER DIAGNÓSTICO DE RENTABILIDAD
                </button>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Ventas de empleados · {profile.businessCode}
                  </h3>
                  <span className="text-[11px] font-bold text-slate-500">
                    Aislado por negocio
                  </span>
                </div>

                {teamSalesSummary.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Aún no hay ventas registradas por empleados en {businessName}{" "}
                    ({profile.businessCode}).
                  </p>
                ) : (
                  <div className="space-y-2">
                    {teamSalesSummary.map((row) => (
                      <div
                        key={row.seller}
                        className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                      >
                        <span className="font-bold text-slate-800">
                          {row.seller}
                        </span>
                        <span className="font-extrabold text-blue-700">
                          {row.units} uds ·{" "}
                          {formatMoney(row.revenueUsd, currency, rates)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ))}

        {activeTab === "productos" && (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold">Mis productos</h2>
                {isEmployeeView && (
                  <p className="text-[11px] font-semibold text-blue-700">
                    {profile.roleLabel}
                  </p>
                )}
              </div>
              <div className="flex rounded-full bg-slate-100 p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setViewMode("lista")}
                  className={`px-3 py-1 rounded-full ${
                    viewMode === "lista"
                      ? "bg-white text-blue-700 shadow-xs"
                      : ""
                  }`}
                >
                  Lista
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("categorias")}
                  className={`px-3 py-1 rounded-full ${
                    viewMode === "categorias"
                      ? "bg-white text-blue-700 shadow-xs"
                      : ""
                  }`}
                >
                  Por categorías
                </button>
              </div>
            </div>

            <CurrencySwitcher />

            {products.map((prod) => {
              const units = saleUnits[prod.id] ?? 1;
              const method = saleMethod[prod.id] ?? "Efectivo";
              const refValue = saleReference[prod.id] ?? "";
              const seller = saleSeller[prod.id] ?? username;
              const photoLabel = salePhotoName[prod.id] ?? "";
              const soldMonthUnits = prod.sales.reduce(
                (acc, s) => acc + s.units,
                0
              );
              const unitMarginUsd = prod.priceUsd - prod.variableCostUsd;
              const isHistoryOpen = expandedHistory[prod.id] ?? false;

              return (
                <div
                  key={prod.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase text-slate-400">
                        {prod.category || "General"}
                      </span>
                      {!isEmployeeView && (
                        <button
                          type="button"
                          onClick={() =>
                            setProducts((prev) =>
                              prev.filter((item) => item.id !== prod.id)
                            )
                          }
                          className="text-xs font-bold text-red-600"
                        >
                          Eliminar
                        </button>
                      )}
                    </div>

                    <input
                      value={prod.name}
                      onChange={(e) =>
                        setProducts((prev) =>
                          prev.map((item) =>
                            item.id === prod.id
                              ? { ...item, name: e.target.value }
                              : item
                          )
                        )
                      }
                      aria-label="Nombre del producto"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-extrabold text-slate-900"
                    />

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-slate-50 p-2.5">
                        <p className="text-[10px] font-bold text-slate-500">
                          PRECIO
                        </p>
                        <p className="font-extrabold text-slate-900">
                          {formatMoney(prod.priceUsd, currency, rates)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2.5">
                        <p className="text-[10px] font-bold text-slate-500">
                          COSTO VARIABLE
                        </p>
                        <p className="font-extrabold text-slate-900">
                          {formatMoney(prod.variableCostUsd, currency, rates)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2.5">
                        <p className="text-[10px] font-bold text-slate-500">
                          VENTAS DEL MES
                        </p>
                        <p className="font-extrabold text-blue-700">
                          {soldMonthUnits} uds
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2.5">
                        <p className="text-[10px] font-bold text-slate-500">
                          MARGEN DE CONTRIBUCIÓN
                        </p>
                        <p className="font-extrabold text-emerald-700">
                          {formatMoney(unitMarginUsd, currency, rates)} / ud
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold text-slate-800">
                        Registrar venta
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setSaleUnits((prev) => ({
                              ...prev,
                              [prod.id]: Math.max(1, (prev[prod.id] ?? 1) - 1),
                            }))
                          }
                          className="h-7 w-7 rounded-full border border-slate-300 bg-white text-xs font-extrabold"
                        >
                          −
                        </button>
                        <span className="min-w-6 text-center text-xs font-extrabold">
                          {units}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSaleUnits((prev) => ({
                              ...prev,
                              [prod.id]: (prev[prod.id] ?? 1) + 1,
                            }))
                          }
                          className="h-7 w-7 rounded-full border border-slate-300 bg-white text-xs font-extrabold"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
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
                            setSaleMethod((prev) => ({ ...prev, [prod.id]: m }))
                          }
                          className={`rounded-lg border py-1.5 px-2 text-[11px] font-bold ${
                            method === m
                              ? "border-blue-700 bg-blue-50 text-blue-700"
                              : "border-slate-200 bg-white text-slate-700"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>

                    {method === "Pago móvil" && (
                      <input
                        value={refValue}
                        onChange={(e) =>
                          setSaleReference((prev) => ({
                            ...prev,
                            [prod.id]: e.target.value,
                          }))
                        }
                        placeholder="Referencia del pago móvil"
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    )}

                    <input
                      value={seller}
                      onChange={(e) =>
                        setSaleSeller((prev) => ({
                          ...prev,
                          [prod.id]: e.target.value,
                        }))
                      }
                      placeholder="¿Quién hizo la venta?"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />

                    <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white py-2 px-3 text-[11px] font-semibold text-slate-600 cursor-pointer">
                      <span>
                        📷{" "}
                        {photoLabel
                          ? `Foto: ${photoLabel}`
                          : "Tomar foto (opcional)"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setSalePhotoName((prev) => ({
                              ...prev,
                              [prod.id]: file.name,
                            }));
                          }
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        recordSale(
                          prod.id,
                          units,
                          method,
                          method === "Pago móvil" ? refValue : undefined,
                          seller
                        );
                        setSaleReference((prev) => ({ ...prev, [prod.id]: "" }));
                        setSalePhotoName((prev) => ({ ...prev, [prod.id]: "" }));
                      }}
                      className="w-full rounded-full bg-blue-700 py-2.5 text-xs font-extrabold uppercase text-white"
                    >
                      GUARDAR {units} {units === 1 ? "VENTA" : "VENTAS"} DE{" "}
                      {prod.name.toUpperCase()}
                    </button>
                  </div>

                  <div className="pt-1 space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedHistory((prev) => ({
                          ...prev,
                          [prod.id]: !isHistoryOpen,
                        }))
                      }
                      className="flex w-full items-center justify-between text-xs font-extrabold text-slate-700"
                    >
                      <span>Historial diario ({prod.sales.length})</span>
                      <span>{isHistoryOpen ? "▲" : "▼"}</span>
                    </button>

                    {isHistoryOpen && (
                      <div className="space-y-1.5 pt-1">
                        {prod.sales.length === 0 ? (
                          <p className="text-[11px] text-slate-400">
                            Aún no hay ventas registradas para este producto.
                          </p>
                        ) : (
                          prod.sales.map((s) => (
                            <div
                              key={s.id}
                              className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                            >
                              <div>
                                <p className="font-bold text-slate-800">
                                  {s.units} ud · {s.paymentMethod}
                                  {s.reference ? ` · Ref: ${s.reference}` : ""}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {s.timestamp} · Vendedor: {s.seller || "—"}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-900">
                                  {formatMoney(s.incomeUsd, currency, rates)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProducts((prev) =>
                                      prev.map((item) =>
                                        item.id === prod.id
                                          ? {
                                              ...item,
                                              sales: item.sales.filter(
                                                (sale) => sale.id !== s.id
                                              ),
                                            }
                                          : item
                                      )
                                    )
                                  }
                                  className="text-xs font-bold text-red-600"
                                  title="Eliminar registro"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {!isEmployeeView && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase text-slate-700">
                  + AGREGAR MÁS PRODUCTOS
                </h3>
                <input
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  placeholder="Nombre del producto"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  value={newProductCategory}
                  onChange={(e) => setNewProductCategory(e.target.value)}
                  placeholder="Categoría"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={newProductPrice}
                    onChange={(e) => setNewProductPrice(e.target.value)}
                    placeholder="Precio venta (USD)"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={newProductCost}
                    onChange={(e) => setNewProductCost(e.target.value)}
                    placeholder="Costo variable (USD)"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={addProduct}
                  className="w-full rounded-full border border-blue-700 py-2.5 text-xs font-extrabold text-blue-700"
                >
                  AÑADIR PRODUCTO
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === "asesor" && !isEmployeeView && (
          <div className="p-4 space-y-4">
            <h2 className="text-xl font-extrabold">
              Asesor de servicios y metas
            </h2>
            <CurrencySwitcher />

            {services.map((srv) => (
              <div
                key={srv.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2"
              >
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-sm">{srv.name}</h3>
                  <span className="text-xs font-bold text-blue-700">
                    Margen:{" "}
                    {formatMoney(srv.priceUsd - srv.costUsd, currency, rates)}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Precio: {formatMoney(srv.priceUsd, currency, rates)} · Costo:{" "}
                  {formatMoney(srv.costUsd, currency, rates)} ·{" "}
                  {srv.monthlyCount}/mes
                </p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setServices((prev) =>
                        prev.map((item) =>
                          item.id === srv.id
                            ? {
                                ...item,
                                monthlyCount: Math.max(0, item.monthlyCount - 5),
                              }
                            : item
                        )
                      )
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold"
                  >
                    −5 al mes
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setServices((prev) =>
                        prev.map((item) =>
                          item.id === srv.id
                            ? { ...item, monthlyCount: item.monthlyCount + 5 }
                            : item
                        )
                      )
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold"
                  >
                    +5 al mes
                  </button>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={generateAdvisorProjection}
              className="w-full rounded-full bg-blue-700 py-3.5 text-xs font-extrabold uppercase text-white"
            >
              GENERAR PROYECCIÓN Y CONSEJOS
            </button>

            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs leading-relaxed text-slate-800 font-medium">
              {advisorReport ?? buildViabilityMessage(0)}
            </div>
          </div>
        )}

        {activeTab === "negocio" && (
          <NegocioTab
            businessName={businessName}
            onChangeBusinessName={setBusinessName}
            accessCode={cleanCode}
            accessLabel={profile.roleLabel}
            username={username}
            currency={currency}
            onChangeCurrency={setCurrency}
            rates={rates}
            products={products}
            totalFixedUsd={metrics.totalFixedUsd}
            onLogout={() => setScreen("welcome")}
          />
        )}

        {activeTab === "tasas" && (
          <TasasTab
            rates={rates}
            onChangeRates={setRates}
            currency={currency}
            onChangeCurrency={setCurrency}
          />
        )}

        {activeTab === "noticias" && <NoticiasTab />}
      </div>

      <nav
        className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-200 grid py-2 px-1 z-20 ${
          isEmployeeView ? "grid-cols-5" : "grid-cols-6"
        }`}
      >
        {visibleTabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-[9px] font-extrabold tracking-tight transition ${
                active ? "text-blue-700 bg-blue-50" : "text-slate-500"
              }`}
            >
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}