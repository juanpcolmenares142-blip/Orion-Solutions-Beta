import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CurrencyCode,
  ExchangeRates,
  FixedCosts,
  PaymentMethod,
  ProductItem,
  ServiceItem,
  TabId,
  estimateOlsTrend,
  getTodayIsoDate,
  resolveAccessProfile,
  syncDailyRatesWithoutAi,
} from "./orionEconEngine";

export interface BusinessWorkspace {
  businessCode: string;
  businessName: string;
  fixedCosts: FixedCosts;
  products: ProductItem[];
  services: ServiceItem[];
}

export interface PersistedMultiTenantStore {
  activeAccessCode: string;
  usernamesByCode: Record<string, string>;
  passwordsByCode: Record<string, string>;
  disabledCodes: Record<string, boolean>;
  lastUpdatedByCode: Record<string, string>;
  workspaces: Record<string, BusinessWorkspace>;
  rates: ExchangeRates;
  currency: CurrencyCode;
}

const MULTI_TENANT_STORAGE_KEY = "orion_solutions_multitenant_v1";

export function createDefaultWorkspace(businessCode: string): BusinessWorkspace {
  const cleanCode = businessCode.trim() || "200300";
  const isBarber = Number(cleanCode) >= 100000 && Number(cleanCode) < 200000;

  if (isBarber) {
    return {
      businessCode: cleanCode,
      businessName: "Barberia",
      fixedCosts: {
        alquiler: 80,
        servicios: 25,
        nomina: 0,
        marketing: 20,
      },
      products: [
        {
          id: `${cleanCode}-item-1`,
          name: "Corte degradado sencillo",
          category: "BARBERÍA",
          priceUsd: 5,
          variableCostUsd: 1,
          monthlyTargetUnits: 30,
          sales: [],
        },
        {
          id: `${cleanCode}-item-2`,
          name: "Servicio completo",
          category: "BARBERÍA",
          priceUsd: 12,
          variableCostUsd: 2,
          monthlyTargetUnits: 25,
          sales: [],
        },
      ],
      services: [
        {
          id: `${cleanCode}-srv-1`,
          name: "Corte mullet",
          priceUsd: 7,
          costUsd: 2,
          monthlyCount: 15,
        },
      ],
    };
  }

  const defaultNames: Record<string, string> = {
    "200100": "Negocio 200100",
    "200200": "Negocio 200200",
    "200300": "Local",
    "200400": "Negocio 200400",
    "200500": "Negocio 200500",
  };

  return {
    businessCode: cleanCode,
    businessName: defaultNames[cleanCode] ?? `Negocio ${cleanCode}`,
    fixedCosts: {
      alquiler: 100,
      servicios: 20,
      nomina: 120,
      marketing: 0,
    },
    products: [
      {
        id: `${cleanCode}-prod-1`,
        name: "Producto 1",
        category: "General",
        priceUsd: 6,
        variableCostUsd: 2,
        monthlyTargetUnits: 40,
        sales: [],
      },
    ],
    services: [
      {
        id: `${cleanCode}-srv-1`,
        name: "Servicio 1",
        priceUsd: 2,
        costUsd: 0.4,
        monthlyCount: 50,
      },
    ],
  };
}

export const ALL_MANAGED_ACCOUNT_CODES: {
  code: string;
  businessCode: string;
  label: string;
  role: "boss" | "employee";
}[] = (() => {
  const list: {
    code: string;
    businessCode: string;
    label: string;
    role: "boss" | "employee";
  }[] = [];

  const groups = [
    { prefix: 100000, sector: "Barbería" },
    { prefix: 200000, sector: "Venta de productos al menor" },
  ];

  for (const g of groups) {
    for (let biz = 1; biz <= 5; biz++) {
      const base = g.prefix + biz * 100;
      list.push({
        code: String(base),
        businessCode: String(base),
        label: `${g.sector} · Soy el jefe`,
        role: "boss",
      });
      for (let emp = 1; emp <= 5; emp++) {
        list.push({
          code: String(base + emp),
          businessCode: String(base),
          label: `${g.sector} · Soy empleado`,
          role: "employee",
        });
      }
    }
  }
  return list;
})();

function buildInitialStore(): PersistedMultiTenantStore {
  const codes = [
    "100100",
    "100200",
    "100300",
    "100400",
    "100500",
    "200100",
    "200200",
    "200300",
    "200400",
    "200500",
  ];
  const workspaces: Record<string, BusinessWorkspace> = {};
  for (const c of codes) {
    workspaces[c] = createDefaultWorkspace(c);
  }

  return {
    activeAccessCode: "200300",
    usernamesByCode: {
      "200300": "Usuario",
    },
    passwordsByCode: {},
    disabledCodes: {},
    lastUpdatedByCode: {},
    workspaces,
    rates: {
      bcvToBs: 949.2226,
      paraleloToBs: 1112.5,
      bcvSource: "Portal Oficial BCV (bcv.org.ve)",
      paraleloSource: "Binance promedio diario (USDT/VES)",
      lastDailySyncDate: "",
    },
    currency: "USD_BCV",
  };
}

export function useOrionMultiTenantEngine() {
  const [store, setStore] = useState<PersistedMultiTenantStore>(() => {
    try {
      const raw = localStorage.getItem(MULTI_TENANT_STORAGE_KEY);
      if (!raw) return buildInitialStore();
      const parsed = JSON.parse(raw) as Partial<PersistedMultiTenantStore>;
      const base = buildInitialStore();
      return {
        ...base,
        ...parsed,
        usernamesByCode: {
          ...base.usernamesByCode,
          ...(parsed.usernamesByCode ?? {}),
        },
        passwordsByCode: {
          ...base.passwordsByCode,
          ...(parsed.passwordsByCode ?? {}),
        },
        disabledCodes: {
          ...base.disabledCodes,
          ...(parsed.disabledCodes ?? {}),
        },
        lastUpdatedByCode: {
          ...base.lastUpdatedByCode,
          ...(parsed.lastUpdatedByCode ?? {}),
        },
        workspaces: {
          ...base.workspaces,
          ...(parsed.workspaces ?? {}),
        },
      };
    } catch {
      return buildInitialStore();
    }
  });

  const [activeTab, setActiveTab] = useState<TabId>("camino");

  useEffect(() => {
    try {
      localStorage.setItem(MULTI_TENANT_STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignorar errores de almacenamiento local
    }
  }, [store]);

  const profile = useMemo(() => {
    const rawProfile = resolveAccessProfile(store.activeAccessCode);
    const existingWs = store.workspaces[rawProfile.businessCode];
    return {
      ...rawProfile,
      businessName: existingWs?.businessName ?? rawProfile.businessName,
    };
  }, [store.activeAccessCode, store.workspaces]);

  const activeWorkspace: BusinessWorkspace = useMemo(() => {
    return (
      store.workspaces[profile.businessCode] ??
      createDefaultWorkspace(profile.businessCode)
    );
  }, [profile.businessCode, store.workspaces]);

  const username =
    store.usernamesByCode[store.activeAccessCode] ?? profile.defaultUsername;

  const setAccessCode = useCallback((code: string) => {
    const clean = code.trim();
    const resolved = resolveAccessProfile(clean);
    setStore((prev) => {
      const bizCode = resolved.businessCode;
      const nextWorkspaces = prev.workspaces[bizCode]
        ? prev.workspaces
        : {
            ...prev.workspaces,
            [bizCode]: createDefaultWorkspace(bizCode),
          };
      const nextUsernames = prev.usernamesByCode[clean]
        ? prev.usernamesByCode
        : {
            ...prev.usernamesByCode,
            [clean]: resolved.defaultUsername,
          };

      return {
        ...prev,
        activeAccessCode: clean,
        workspaces: nextWorkspaces,
        usernamesByCode: nextUsernames,
      };
    });
  }, []);

  const setUsername = useCallback((name: string) => {
    const nowStr = new Date().toLocaleString("es-VE");
    setStore((prev) => ({
      ...prev,
      usernamesByCode: {
        ...prev.usernamesByCode,
        [prev.activeAccessCode]: name,
      },
      lastUpdatedByCode: {
        ...prev.lastUpdatedByCode,
        [prev.activeAccessCode]: nowStr,
      },
    }));
  }, []);

  const setBusinessName = useCallback(
    (name: string) => {
      const bizCode = profile.businessCode;
      setStore((prev) => {
        const currentWs =
          prev.workspaces[bizCode] ?? createDefaultWorkspace(bizCode);
        return {
          ...prev,
          workspaces: {
            ...prev.workspaces,
            [bizCode]: {
              ...currentWs,
              businessName: name,
            },
          },
        };
      });
    },
    [profile.businessCode]
  );

  const setCurrency = useCallback((currency: CurrencyCode) => {
    setStore((prev) => ({ ...prev, currency }));
  }, []);

  const setRates = useCallback((nextRates: Partial<ExchangeRates>) => {
    setStore((prev) => ({
      ...prev,
      rates: {
        ...prev.rates,
        ...nextRates,
      },
    }));
  }, []);

  const runDailySync = useCallback(async (force = false) => {
    setStore((prev) => {
      syncDailyRatesWithoutAi(prev.rates, force).then((updated) => {
        setStore((latest) => ({ ...latest, rates: updated }));
      });
      return prev;
    });
  }, []);

  useEffect(() => {
    runDailySync(false);
  }, [runDailySync]);

  const setFixedCosts = useCallback(
    (updater: FixedCosts | ((prev: FixedCosts) => FixedCosts)) => {
      const bizCode = profile.businessCode;
      setStore((prev) => {
        const currentWs =
          prev.workspaces[bizCode] ?? createDefaultWorkspace(bizCode);
        const nextCosts =
          typeof updater === "function"
            ? updater(currentWs.fixedCosts)
            : updater;
        return {
          ...prev,
          workspaces: {
            ...prev.workspaces,
            [bizCode]: {
              ...currentWs,
              fixedCosts: nextCosts,
            },
          },
        };
      });
    },
    [profile.businessCode]
  );

  const setProducts = useCallback(
    (updater: ProductItem[] | ((prev: ProductItem[]) => ProductItem[])) => {
      const bizCode = profile.businessCode;
      setStore((prev) => {
        const currentWs =
          prev.workspaces[bizCode] ?? createDefaultWorkspace(bizCode);
        const nextProducts =
          typeof updater === "function"
            ? updater(currentWs.products)
            : updater;
        return {
          ...prev,
          workspaces: {
            ...prev.workspaces,
            [bizCode]: {
              ...currentWs,
              products: nextProducts,
            },
          },
        };
      });
    },
    [profile.businessCode]
  );

  const setServices = useCallback(
    (updater: ServiceItem[] | ((prev: ServiceItem[]) => ServiceItem[])) => {
      const bizCode = profile.businessCode;
      setStore((prev) => {
        const currentWs =
          prev.workspaces[bizCode] ?? createDefaultWorkspace(bizCode);
        const nextServices =
          typeof updater === "function"
            ? updater(currentWs.services)
            : updater;
        return {
          ...prev,
          workspaces: {
            ...prev.workspaces,
            [bizCode]: {
              ...currentWs,
              services: nextServices,
            },
          },
        };
      });
    },
    [profile.businessCode]
  );

  const setAccountPassword = useCallback((code: string, password: string) => {
    const clean = code.trim();
    const nowStr = new Date().toLocaleString("es-VE");
    setStore((prev) => ({
      ...prev,
      passwordsByCode: {
        ...prev.passwordsByCode,
        [clean]: password,
      },
      lastUpdatedByCode: {
        ...prev.lastUpdatedByCode,
        [clean]: nowStr,
      },
    }));
  }, []);

  const applyDisabledChanges = useCallback(
    (nextDisabledMap: Record<string, boolean>) => {
      const nowStr = new Date().toLocaleString("es-VE");
      setStore((prev) => {
        const updatedTimes = { ...prev.lastUpdatedByCode };
        for (const key of Object.keys(nextDisabledMap)) {
          if (prev.disabledCodes[key] !== nextDisabledMap[key]) {
            updatedTimes[key] = nowStr;
          }
        }
        return {
          ...prev,
          disabledCodes: {
            ...prev.disabledCodes,
            ...nextDisabledMap,
          },
          lastUpdatedByCode: updatedTimes,
        };
      });
    },
    []
  );

  const resetAccountCompletely = useCallback((code: string) => {
    const clean = code.trim();
    const resolved = resolveAccessProfile(clean);
    const bizCode = resolved.businessCode;

    setStore((prev) => {
      const nextUsernames = { ...prev.usernamesByCode };
      const oldUsername = nextUsernames[clean];
      delete nextUsernames[clean];

      const nextPasswords = { ...prev.passwordsByCode };
      delete nextPasswords[clean];

      const nextLastUpdated = { ...prev.lastUpdatedByCode };
      delete nextLastUpdated[clean];

      const nextWorkspaces = { ...prev.workspaces };

      if (resolved.role === "boss") {
        nextWorkspaces[bizCode] = createDefaultWorkspace(bizCode);
      } else if (nextWorkspaces[bizCode]) {
        const ws = nextWorkspaces[bizCode];
        const cleanedProducts = ws.products.map((p) => ({
          ...p,
          sales: p.sales.filter((s) => {
            const seller = (s.seller || "").trim();
            return (
              seller !== clean &&
              seller !== resolved.defaultUsername &&
              (!oldUsername || seller !== oldUsername)
            );
          }),
        }));
        nextWorkspaces[bizCode] = {
          ...ws,
          products: cleanedProducts,
        };
      }

      return {
        ...prev,
        usernamesByCode: nextUsernames,
        passwordsByCode: nextPasswords,
        lastUpdatedByCode: nextLastUpdated,
        workspaces: nextWorkspaces,
      };
    });
  }, []);

  const recordSale = useCallback(
    (
      productId: string,
      units: number,
      paymentMethod: PaymentMethod,
      reference?: string,
      seller?: string
    ) => {
      if (units <= 0) return;
      const bizCode = profile.businessCode;
      const effectiveSeller = (seller || username || profile.code).trim();
      const now = new Date();

      setStore((prev) => {
        const currentWs =
          prev.workspaces[bizCode] ?? createDefaultWorkspace(bizCode);

        const updatedProducts = currentWs.products.map((prod) => {
          if (prod.id !== productId) return prod;
          const incomeUsd = units * prod.priceUsd;
          const profitUsd = units * (prod.priceUsd - prod.variableCostUsd);
          const entry = {
            id: `${bizCode}-${Date.now()}-${Math.random()
              .toString(36)
              .slice(2, 6)}`,
            units,
            paymentMethod,
            reference,
            seller: effectiveSeller,
            timestamp: now.toLocaleString("es-VE", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            }),
            dateIso: now.toISOString().slice(0, 10),
            incomeUsd,
            profitUsd,
          };
          return { ...prod, sales: [entry, ...prod.sales] };
        });

        return {
          ...prev,
          workspaces: {
            ...prev.workspaces,
            [bizCode]: {
              ...currentWs,
              products: updatedProducts,
            },
          },
        };
      });
    },
    [profile.businessCode, profile.code, username]
  );

  const metrics = useMemo(() => {
    const { fixedCosts, products } = activeWorkspace;
    const { rates } = store;

    const totalFixedUsd =
      fixedCosts.alquiler +
      fixedCosts.servicios +
      fixedCosts.nomina +
      fixedCosts.marketing;

    const allSales = products.flatMap((p) => p.sales);
    const totalUnitsSold = allSales.reduce((acc, s) => acc + s.units, 0);
    const totalRevenueUsd = allSales.reduce((acc, s) => acc + s.incomeUsd, 0);
    const totalVariableCostSoldUsd = products.reduce(
      (acc, p) =>
        acc + p.sales.reduce((sAcc, s) => sAcc + s.units * p.variableCostUsd, 0),
      0
    );

    const totalProductUnits = products.map((p) =>
      p.sales.reduce((acc, s) => acc + s.units, 0)
    );
    const sumUnits = totalProductUnits.reduce((a, b) => a + b, 0);

    const weightedContributionMarginUsd =
      products.length === 0
        ? 1
        : products.reduce((acc, p, idx) => {
            const weight =
              sumUnits > 0
                ? totalProductUnits[idx] / sumUnits
                : 1 / products.length;
            const unitCm = Math.max(0.01, p.priceUsd - p.variableCostUsd);
            return acc + weight * unitCm;
          }, 0);

    const primary = products[0];
    const primaryPrice = primary ? Math.max(0.01, primary.priceUsd) : 1;
    const primaryVarCost = primary ? primary.variableCostUsd : 0;

    const breakEvenUnits = Math.ceil(
      totalFixedUsd / weightedContributionMarginUsd
    );
    const breakEvenRevenueUsd = breakEvenUnits * primaryPrice;

    const targetProfitUsd = totalFixedUsd * 0.2;
    const profitableUnitsNeeded = Math.ceil(
      (totalFixedUsd + targetProfitUsd) / weightedContributionMarginUsd
    );

    const remainingUnitsToBreakEven = Math.max(
      0,
      breakEvenUnits - totalUnitsSold
    );
    const remainingUnitsToProfit = Math.max(
      0,
      profitableUnitsNeeded - totalUnitsSold
    );

    const marginPct =
      primaryPrice > 0
        ? Math.round(((primaryPrice - primaryVarCost) / primaryPrice) * 100)
        : 0;

    const monthlyResultUsd =
      totalRevenueUsd - totalVariableCostSoldUsd - totalFixedUsd;
    const objectivePct =
      breakEvenUnits > 0
        ? Math.min(100, Math.round((totalUnitsSold / breakEvenUnits) * 100))
        : 0;

    const fxSpreadPct =
      rates.bcvToBs > 0
        ? Number(
            (
              ((rates.paraleloToBs - rates.bcvToBs) / rates.bcvToBs) *
              100
            ).toFixed(2)
          )
        : 0;

    const fxGapUsd = Number(
      (
        ((totalFixedUsd + totalVariableCostSoldUsd) *
          (rates.paraleloToBs - rates.bcvToBs)) /
        Math.max(0.01, rates.bcvToBs)
      ).toFixed(2)
    );

    const byDateMap = new Map<string, number>();
    for (const s of allSales) {
      const key = s.dateIso || getTodayIsoDate();
      byDateMap.set(key, (byDateMap.get(key) ?? 0) + s.units);
    }
    const orderedDates = Array.from(byDateMap.keys()).sort();
    const dailySeries = orderedDates.map((d) => byDateMap.get(d) ?? 0);
    const ols = estimateOlsTrend(dailySeries, 30);

    return {
      totalFixedUsd,
      totalUnitsSold,
      totalRevenueUsd,
      totalVariableCostSoldUsd,
      weightedContributionMarginUsd,
      breakEvenUnits,
      breakEvenRevenueUsd,
      profitableUnitsNeeded,
      remainingUnitsToBreakEven,
      remainingUnitsToProfit,
      marginPct,
      monthlyResultUsd,
      objectivePct,
      fxSpreadPct,
      fxGapUsd,
      ols,
    };
  }, [activeWorkspace, store.rates]);

  return {
    profile,
    accessCode: store.activeAccessCode,
    setAccessCode,
    username,
    setUsername,
    usernamesByCode: store.usernamesByCode,
    passwordsByCode: store.passwordsByCode,
    disabledCodes: store.disabledCodes,
    lastUpdatedByCode: store.lastUpdatedByCode,
    setAccountPassword,
    applyDisabledChanges,
    resetAccountCompletely,
    businessName: activeWorkspace.businessName,
    setBusinessName,
    rates: store.rates,
    setRates,
    runDailySync,
    currency: store.currency,
    setCurrency,
    activeTab,
    setActiveTab,
    fixedCosts: activeWorkspace.fixedCosts,
    setFixedCosts,
    products: activeWorkspace.products,
    setProducts,
    services: activeWorkspace.services,
    setServices,
    recordSale,
    metrics,
  };
}