"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, KeyRound, Loader2, X } from "lucide-react";

type DialogBaseProps = {
  open: boolean;
  titre: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onCancel: () => void;
};

function useEscape(open: boolean, loading: boolean, onCancel: () => void) {
  useEffect(() => {
    if (!open) return;
    const gererTouche = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", gererTouche);
    return () => window.removeEventListener("keydown", gererTouche);
  }, [open, loading, onCancel]);
}

export function ConfirmDialog({
  open,
  titre,
  message,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  danger = false,
  loading = false,
  icone,
  onConfirm,
  onCancel,
}: DialogBaseProps & {
  icone?: ReactNode;
  onConfirm: () => void | Promise<void>;
}) {
  useEscape(open, loading, onCancel);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="p-6 border-b flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
              danger ? "bg-red-100" : "bg-blue-100"
            }`}
          >
            {icone || (
              <AlertTriangle className={`w-5 h-5 ${danger ? "text-red-600" : "text-blue-600"}`} />
            )}
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-900">{titre}</h3>
          </div>
          <button
            onClick={onCancel}
            disabled={loading}
            className="p-1 text-gray-500 hover:text-gray-800 disabled:opacity-40"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {message && <div className="px-6 py-5 text-sm text-gray-700">{message}</div>}

        <div className="px-6 py-4 bg-gray-50 border-t flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 border rounded-lg text-gray-800 hover:bg-white disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            onClick={() => void onConfirm()}
            disabled={loading}
            className={`px-4 py-2 text-white rounded-lg flex items-center gap-2 disabled:opacity-50 ${
              danger ? "bg-red-700 hover:bg-red-800" : "bg-blue-700 hover:bg-blue-800"
            }`}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PromptDialog({
  open,
  titre,
  message,
  label,
  placeholder = "",
  minLength = 0,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  loading = false,
  onConfirm,
  onCancel,
}: DialogBaseProps & {
  label: string;
  placeholder?: string;
  minLength?: number;
  onConfirm: (valeur: string) => void | Promise<void>;
}) {
  const [valeur, setValeur] = useState("");
  const [afficher, setAfficher] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (open) {
      setValeur("");
      setAfficher(false);
      setErreur("");
    }
  }, [open]);

  useEscape(open, loading, onCancel);

  if (!open) return null;

  const soumettre = () => {
    if (minLength > 0 && valeur.length < minLength) {
      setErreur(`Le mot de passe doit contenir au moins ${minLength} caractères.`);
      return;
    }
    setErreur("");
    void onConfirm(valeur);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="p-6 border-b flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
            <KeyRound className="w-5 h-5 text-amber-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-900">{titre}</h3>
            {message && <p className="text-sm text-gray-600 mt-1">{message}</p>}
          </div>
          <button
            onClick={onCancel}
            disabled={loading}
            className="p-1 text-gray-500 hover:text-gray-800 disabled:opacity-40"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          <label className="block text-xs font-semibold text-gray-700">{label}</label>
          <input
            autoFocus
            type={afficher ? "text" : "password"}
            value={valeur}
            placeholder={placeholder}
            onChange={(e) => {
              setValeur(e.target.value);
              if (erreur) setErreur("");
            }}
            className="w-full border rounded-lg px-3 py-2.5 text-sm text-black focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <label className="flex items-center gap-2 text-xs text-gray-700">
            <input
              type="checkbox"
              checked={afficher}
              onChange={(e) => setAfficher(e.target.checked)}
            />
            Afficher le mot de passe
          </label>
          {erreur && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {erreur}
            </p>
          )}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 border rounded-lg text-gray-800 hover:bg-white disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            onClick={soumettre}
            disabled={loading || !valeur}
            className="px-4 py-2 bg-blue-700 text-white rounded-lg flex items-center gap-2 hover:bg-blue-800 disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
