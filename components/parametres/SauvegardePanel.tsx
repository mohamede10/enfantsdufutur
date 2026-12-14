"use client";

import { useState } from "react";
import {
  Database, Download, Upload, AlertTriangle, CheckCircle,
  Loader2, FileText,
} from "lucide-react";

export default function SauvegardePanel() {
  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [fichier, setFichier] = useState<File | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const telecharger = async () => {
    setExporting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/parametres/sauvegarde");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Export impossible");
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="?([^";]+)"?/i);
      const nom = match?.[1] || `eief_dump_${new Date().toISOString().slice(0, 10)}.sql`;
      const url = URL.createObjectURL(blob);
      const lien = document.createElement("a");
      lien.href = url;
      lien.download = nom;
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      URL.revokeObjectURL(url);
      setMessage({ type: "ok", text: `Sauvegarde téléchargée : ${nom}` });
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    } finally {
      setExporting(false);
    }
  };

  const restaurer = async () => {
    if (!fichier) {
      setMessage({ type: "err", text: "Sélectionnez un fichier SQL." });
      return;
    }
    if (confirmation !== "RESTAURER") {
      setMessage({ type: "err", text: "Saisissez RESTAURER pour confirmer." });
      return;
    }
    setRestoring(true);
    setMessage(null);
    try {
      const sql = await fichier.text();
      const res = await fetch("/api/admin/parametres/sauvegarde", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql, confirmation }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Restauration impossible");
      setMessage({ type: "ok", text: "Restauration terminée. Rechargez l'application." });
      setConfirmation("");
      setFichier(null);
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-6">
      {message && (
        <div
          className={`p-3 rounded-lg text-sm flex items-center gap-2 ${
            message.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {message.type === "ok" ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-red-800">Zone sensible</p>
          <p className="text-sm text-red-700 mt-1">
            Une restauration remplace les données actuelles par celles du fichier SQL. Faites d&apos;abord une
            sauvegarde et vérifiez l&apos;origine du fichier.
          </p>
        </div>
      </div>

      <section className="bg-white rounded-xl border shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-1">
          <Database className="w-5 h-5 text-blue-600" /> Sauvegarde de la base
        </h2>
        <p className="text-sm text-gray-600 mb-5">
          Génère un dump SQL complet de la base EIEF et le télécharge dans votre navigateur.
        </p>
        <button
          onClick={telecharger}
          disabled={exporting}
          className="bg-blue-700 text-white px-5 py-2.5 rounded-lg flex items-center gap-2 hover:bg-blue-800 disabled:opacity-50"
        >
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          Télécharger la sauvegarde
        </button>
      </section>

      <section className="bg-white rounded-xl border shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-1">
          <Upload className="w-5 h-5 text-amber-600" /> Restauration
        </h2>
        <p className="text-sm text-gray-600 mb-5">
          Importez un dump SQL généré par la sauvegarde, puis confirmez explicitement.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2">Fichier SQL</label>
            <label className="border-2 border-dashed rounded-lg p-5 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50">
              <FileText className="w-6 h-6 text-gray-500 mb-2" />
              <span className="text-sm text-gray-800 font-medium">
                {fichier ? fichier.name : "Choisir un fichier .sql"}
              </span>
              <span className="text-xs text-gray-500 mt-1">SQL en texte brut uniquement</span>
              <input
                type="file"
                accept=".sql,text/plain,application/sql"
                className="hidden"
                onChange={(e) => setFichier(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Saisissez <span className="font-mono font-bold">RESTAURER</span> pour confirmer
            </label>
            <input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="RESTAURER"
              className="w-full md:w-80 border rounded-lg px-3 py-2 text-sm text-black font-mono focus:ring-2 focus:ring-red-500 outline-none"
            />
          </div>

          <button
            onClick={restaurer}
            disabled={restoring || !fichier || confirmation !== "RESTAURER"}
            className="bg-red-700 text-white px-5 py-2.5 rounded-lg flex items-center gap-2 hover:bg-red-800 disabled:opacity-50"
          >
            {restoring ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Restaurer la base
          </button>
        </div>
      </section>
    </div>
  );
}
