import React, { useMemo, useState } from "react";
import { ALL_MANAGED_ACCOUNT_CODES } from "./orionMultiTenant";

interface OwnerAdminPanelProps {
  usernamesByCode: Record<string, string>;
  disabledCodes: Record<string, boolean>;
  onSaveDisabledMap: (nextMap: Record<string, boolean>) => void;
  onResetAccount: (code: string) => void;
  onRefreshList: () => void;
  onExit: () => void;
}

export const OwnerAdminPanel: React.FC<OwnerAdminPanelProps> = ({
  usernamesByCode,
  disabledCodes,
  onSaveDisabledMap,
  onResetAccount,
  onRefreshList,
  onExit,
}) => {
  const [draftDisabled, setDraftDisabled] = useState<Record<string, boolean>>(
    {}
  );
  const [statusMessage, setStatusMessage] = useState<string>("Todo guardado.");

  const unsavedCodes = useMemo(() => {
    return Object.keys(draftDisabled).filter(
      (code) => Boolean(draftDisabled[code]) !== Boolean(disabledCodes[code])
    );
  }, [draftDisabled, disabledCodes]);

  const toggleAccount = (code: string) => {
    const currentVal =
      code in draftDisabled ? draftDisabled[code] : Boolean(disabledCodes[code]);
    setDraftDisabled((prev) => ({
      ...prev,
      [code]: !currentVal,
    }));
  };

  const handleSaveChanges = () => {
    if (unsavedCodes.length === 0) return;
    const merged: Record<string, boolean> = { ...disabledCodes };
    for (const code of unsavedCodes) {
      merged[code] = draftDisabled[code];
    }
    onSaveDisabledMap(merged);
    setDraftDisabled({});
    setStatusMessage("Todo guardado.");
  };

  const handleResetClick = (code: string) => {
    const ok = window.confirm(
      `¿Resetear la cuenta ${code}? Se borrará su usuario, contraseña, perfil, último cambio y toda su información económica.`
    );
    if (!ok) return;
    onResetAccount(code);
    setDraftDisabled((prev) => {
      const next = { ...prev };
      delete next[code];
      return next;
    });
    setStatusMessage(`Cuenta ${code} reseteada por completo.`);
  };

  return (
    <div className="min-h-screen bg-slate-50 max-w-md mx-auto pb-28">
      <div className="p-4 space-y-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900">
            Cuentas de la app
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Desactiva una cuenta para que no pueda entrar. Actívala para
            devolverle el acceso. Los cambios se aplican al tocar «Guardar
            cambios».
          </p>
        </div>

        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-extrabold ${
            unsavedCodes.length > 0
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : "border-slate-200 bg-white text-slate-700"
          }`}
        >
          {unsavedCodes.length > 0
            ? `Tienes ${unsavedCodes.length} ${
                unsavedCodes.length === 1 ? "cambio" : "cambios"
              } sin guardar.`
            : statusMessage}
        </div>

        <button
          type="button"
          onClick={onRefreshList}
          className="w-full rounded-full border border-slate-200 bg-white py-3 text-xs font-extrabold uppercase tracking-wide text-slate-800 shadow-xs"
        >
          ACTUALIZAR LISTA
        </button>

        <div className="space-y-3 pt-1">
          {ALL_MANAGED_ACCOUNT_CODES.map((item) => {
            const isDisabled =
              item.code in draftDisabled
                ? draftDisabled[item.code]
                : Boolean(disabledCodes[item.code]);
            const isDirty = unsavedCodes.includes(item.code);
            const displayUser = usernamesByCode[item.code] || "Sin usuario";

            return (
              <div
                key={item.code}
                className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5 shadow-xs"
              >
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    {item.code} · {displayUser}
                  </p>
                  <p className="text-xs text-slate-500">{item.label}</p>
                  {isDirty && (
                    <p className="text-[10px] font-extrabold uppercase text-orange-600 mt-1">
                      SIN GUARDAR
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleResetClick(item.code)}
                    className="rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-extrabold text-amber-800"
                  >
                    ↻ Resetear
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleAccount(item.code)}
                    className={`rounded-full px-4 py-1.5 text-xs font-extrabold text-white transition ${
                      isDisabled ? "bg-slate-900" : "bg-blue-700"
                    }`}
                  >
                    {isDisabled ? "Desactivada" : "Activa"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white/95 border-t border-slate-200 p-3 grid grid-cols-2 gap-3 z-30">
        <button
          type="button"
          onClick={handleSaveChanges}
          disabled={unsavedCodes.length === 0}
          className={`rounded-2xl py-3.5 text-xs font-extrabold uppercase tracking-wide text-white transition ${
            unsavedCodes.length > 0
              ? "bg-blue-700"
              : "bg-indigo-300 cursor-not-allowed"
          }`}
        >
          GUARDAR CAMBIOS
        </button>

        <button
          type="button"
          onClick={onExit}
          className="rounded-2xl bg-slate-900 py-3.5 text-xs font-extrabold uppercase tracking-wide text-white"
        >
          SALIR DEL PANEL
        </button>
      </div>
    </div>
  );
};