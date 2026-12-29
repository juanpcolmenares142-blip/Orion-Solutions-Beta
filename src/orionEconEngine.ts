export type CurrencyCode = "USD_BCV" | "BS" | "USD_PARALELO";

export type PaymentMethod =
  | "Punto"
  | "Transferencia"
  | "Efectivo"
  | "Pago móvil";

export type TabId =
  | "camino"
  | "productos"
  | "asesor"
  | "negocio"
  | "tasas"
  | "noticias";

export interface ExchangeRates {
  bcvToBs: number;
  paraleloToBs: number;
  bcvSource: string;
  paraleloSource: string;
  lastDailySyncDate: string;
}

export interface FixedCosts {
  alquiler: number;
  servicios: number;
  nomina: number;
  marketing: number;
}

export interface SaleRecord {
  id: string;
  units: number;
  paymentMethod: PaymentMethod;
  reference?: string;
  seller?: string;
  timestamp: string;
  dateIso: string;
  incomeUsd: number;
  profitUsd: number;
}

export interface ProductItem {
  id: string;
  name: string;
  category: string;
  priceUsd: number;
  variableCostUsd: number;
  monthlyTargetUnits: number;
  sales: SaleRecord[];
}

export interface ServiceItem {
  id: string;
  name: string;
  priceUsd: number;
  costUsd: number;
  monthlyCount: number;
}

export interface ResolvedProfile {
  code: string;
  businessCode: string;
  role: "boss" | "employee";
  roleLabel: string;
  defaultUsername: string;
  businessName: string;
}

export const ACCESS_DIRECTORY: Record<
  string,
  {
    businessCode: string;
    role: "boss" | "employee";
    roleLabel: string;
    defaultUsername: string;
    businessName: string;
  }
> = {
  "100100": {
    businessCode: "100100",
    role: "boss",
    roleLabel: "Barbería · Soy el jefe",
    defaultUsername: "Jefe_100100",
    businessName: "Barberia",
  },
  "100300": {
    businessCode: "100300",
    role: "boss",
    roleLabel: "Barbería · Soy el jefe",
    defaultUsername: "Jefe_100300",
    businessName: "Barberia",
  },
  "100301": {
    businessCode: "100300",
    role: "employee",
    roleLabel: "Barbería · Soy empleado",
    defaultUsername: "Empleado_100301",
    businessName: "Barberia",
  },
  "200100": {
    businessCode: "200100",
    role: "boss",
    roleLabel: "Venta de productos al menor · Soy el jefe",
    defaultUsername: "Jefe_200100",
    businessName: "Negocio 200100",
  },
  "200101": {
    businessCode: "200100",
    role: "employee",
    roleLabel: "Venta de productos al menor · Soy empleado",
    defaultUsername: "Empleado_200101",
    businessName: "Negocio 200100",
  },
  "200102": {
    businessCode: "200100",
    role: "employee",
    roleLabel: "Venta de productos al menor · Soy empleado",
    defaultUsername: "Empleado_200102",
    businessName: "Negocio 200100",
  },
  "200103": {
    businessCode: "200100",
    role: "employee",
    roleLabel: "Venta de productos al menor · Soy empleado",
    defaultUsername: "Empleado_200103",
    businessName: "Negocio 200100",
  },
  "200104": {
    businessCode: "200100",
    role: "employee",
    roleLabel: "Venta de productos al menor · Soy empleado",
    defaultUsername: "Empleado_200104",
    businessName: "Negocio 200100",
  },
  "200105": {
    businessCode: "200100",
    role: "employee",
    roleLabel: "Venta de productos al menor · Soy empleado",
    defaultUsername: "Empleado_200105",
    businessName: "Negocio 200100",
  },
  "200200": {
    businessCode: "200200",
    role: "boss",
    roleLabel: "Venta de productos al menor · Soy el jefe",
    defaultUsername: "Jefe_200200",
    businessName: "Negocio 200200",
  },
  "200300": {
    businessCode: "200300",
    role: "boss",
    roleLabel: "Venta de productos al menor · Soy el jefe",
    defaultUsername: "Usuario",
    businessName: "Local",
  },
  "200301": {
    businessCode: "200300",
    role: "employee",
    roleLabel: "Venta de productos al menor · Soy empleado",
    defaultUsername: "Empleado_200301",
    businessName: "Local",
  },
  "200400": {
    businessCode: "200400",
    role: "boss",
    roleLabel: "Venta de productos al menor · Soy el jefe",
    defaultUsername: "Jefe_200400",
    businessName: "Negocio 200400",
  },
  "200500": {
    businessCode: "200500",
    role: "boss",
    roleLabel: "Venta de productos al menor · Soy el jefe",
    defaultUsername: "Jefe_200500",
    businessName: "Negocio 200500",
  },
};

export function resolveAccessProfile(
  code: string,
  overrideBusinessName?: string
): ResolvedProfile {
  const clean = code.trim() || "200300";
  const known = ACCESS_DIRECTORY[clean];
  if (known) {
    return {
      code: clean,
      businessCode: known.businessCode,
      role: known.role,
      roleLabel: known.roleLabel,
      defaultUsername: known.defaultUsername,
      businessName: overrideBusinessName?.trim() || known.businessName,
    };
  }

  const num = Number(clean);
  if (!Number.isNaN(num) && num >= 100000) {
    const mod100 = num % 100;
    const baseCode = String(num - mod100);
    const isEmp = mod100 > 0;
    const sectorLabel =
      num < 200000 ? "Barbería" : "Venta de productos al menor";
    return {
      code: clean,
      businessCode: baseCode,
      role: isEmp ? "employee" : "boss",
      roleLabel: `${sectorLabel} · ${isEmp ? "Soy empleado" : "Soy el jefe"}`,
      defaultUsername: isEmp ? `Empleado_${clean}` : `Jefe_${clean}`,
      businessName: overrideBusinessName?.trim() || `Negocio ${baseCode}`,
    };
  }

  return {
    code: clean,
    businessCode: "200300",
    role: "boss",
    roleLabel: "Venta de productos al menor · Soy el jefe",
    defaultUsername: "Usuario",
    businessName: overrideBusinessName?.trim() || "Local",
  };
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatMoney(
  amountUsd: number,
  currency: CurrencyCode,
  rates: ExchangeRates
): string {
  const safeUsd = Number.isFinite(amountUsd) ? amountUsd : 0;
  if (currency === "BS") {
    const bsVal = safeUsd * Math.max(0.01, rates.bcvToBs);
    return `Bs ${bsVal.toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (currency === "USD_PARALELO") {
    const bsTotal = safeUsd * Math.max(0.01, rates.bcvToBs);
    const parUsd = bsTotal / Math.max(0.01, rates.paraleloToBs);
    return `$ ${parUsd.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} (Par)`;
  }
  return `$ ${safeUsd.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function estimateOlsTrend(
  series: number[],
  horizonDays = 30
): {
  slope: number;
  intercept: number;
  projectedTotal: number;
  method: string;
} {
  const n = series.length;
  if (n < 2) {
    const avg = n === 1 ? series[0] : 0;
    return {
      slope: 0,
      intercept: avg,
      projectedTotal: Math.max(0, Math.round(avg * horizonDays)),
      method: "Promedio base (OLS listo al sumar más días)",
    };
  }

  let sumT = 0;
  let sumY = 0;
  let sumTT = 0;
  let sumTY = 0;

  for (let i = 0; i < n; i++) {
    const t = i + 1;
    const y = series[i];
    sumT += t;
    sumY += y;
    sumTT += t * t;
    sumTY += t * y;
  }

  const denom = n * sumTT - sumT * sumT;
  const slope = denom !== 0 ? (n * sumTY - sumT * sumY) / denom : 0;
  const intercept = (sumY - slope * sumT) / n;

  let projected = 0;
  for (let step = 1; step <= horizonDays; step++) {
    const tFuture = n + step;
    projected += Math.max(0, intercept + slope * tFuture);
  }

  return {
    slope: Number(slope.toFixed(4)),
    intercept: Number(intercept.toFixed(4)),
    projectedTotal: Math.round(projected),
    method: "Regresión lineal OLS (Y_t = α + β·t)",
  };
}

export async function syncDailyRatesWithoutAi(
  current: ExchangeRates,
  force = false
): Promise<ExchangeRates> {
  const today = getTodayIsoDate();
  if (!force && current.lastDailySyncDate === today) {
    return current;
  }

  let nextBcv = current.bcvToBs;
  let nextParalelo = current.paraleloToBs;

  try {
    const res = await fetch("https://ve.dolarapi.com/v1/dolares", {
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as {
        fuente?: string;
        promedio?: number;
      }[];
      const oficial = data.find((d) =>
        (d.fuente || "").toLowerCase().includes("oficial")
      );
      const paralelo = data.find((d) =>
        (d.fuente || "").toLowerCase().includes("paralelo")
      );
      if (oficial?.promedio && oficial.promedio > 0) {
        nextBcv = Number(oficial.promedio.toFixed(4));
      }
      if (paralelo?.promedio && paralelo.promedio > 0) {
        nextParalelo = Number(paralelo.promedio.toFixed(4));
      }
    }
  } catch {
    // Mantener última tasa conocida si no hay red o CORS
  }

  return {
    ...current,
    bcvToBs: nextBcv,
    paraleloToBs: nextParalelo,
    lastDailySyncDate: today,
  };
}