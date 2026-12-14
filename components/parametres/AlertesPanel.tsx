"use client";

import { useEffect, useState } from "react";
import {
  Bell, RefreshCw, Save, Loader2, CheckCircle, AlertTriangle,
  ShieldAlert, Info,
} from "lucide-react";

type Alerte = {
  niveau: "danger" | "warning" | "info" | "success";
  titre: string;
  message: string;
};

const COULEURS: Record<Alerte["niveau"], string> = {
  danger: "bg-red-50 border-red-200 text-red-800",
  warning: "bg-amber-50 border-amber-200 text-amber-800",
  info: "bg-blue-50 border-blue-200 text-blue-800",
  success: "bg-green-50 border-green-200 text-green-800",
};

const ICONES: Record<Alerte["niveau"], typeof AlertTriangle> = {
  danger: ShieldAlert,
  warning: AlertTriangle,
  info: Info,
  success: CheckCircle,
};

export default function AlertesPanel() {
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [form, setForm] = useState({
    notification_seuil_impaye: "100000",
    notification_jours_echeance: "7",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const charger = async () => {
    setLoading(true);
    try {
      const [notifRes, paramRes] = await Promise.all([
        fetch("/api/admin/parametres/notifications"),
        fetch("/api/admin/parametres/systeme"),
      ]);
      const notifData = await notifRes.json();
      const paramData = await paramRes.json();
      if (!notifRes.ok) throw new Error(notifData.error || "Erreur de chargement des alertes");

      setAlertes(notifData.alertes || []);
      const valeurs: Record<string, string> = {};
      if (Array.isArray(paramData)) {
        for (const row of paramData) valeurs[row.cle] = row.valeur || "";
      }
      setForm({
        notification_seuil_impaye: valeurs.notification_seuil_impaye || String(notifData.seuil ?? "100000"),
        notification_jours_echeance: valeurs.notification_jours_echeance || String(notifData.jours ?? "7"),
      });
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    charger();
  }, []);

  const enregistrer = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/parametres/systeme", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ valeurs: form }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Enregistrement impossible");
      setMessage({ type: "ok", text: "Seuils enregistrés." });
      await charger();
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    } finally {
      setSaving(false);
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

      <section className="bg-white rounded-xl border shadow-sm p-6">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-600" /> Notifications / alertes
            </h2>
            <p className="text-sm text-gray-600">État des impayés et échéances à surveiller.</p>
          </div>
          <button
            onClick={charger}
            disabled={loading}
            className="border rounded-lg px-3 py-2 text-sm text-gray-800 flex items-center gap-2 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Actualiser
          </button>
        </div>

        {loading ? (
          <div className="py-8 text-center text-gray-600">
            <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Calcul des alertes…
          </div>
        ) : alertes.length === 0 ? (
          <p className="text-sm text-gray-600">Aucune alerte.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {alertes.map((alerte, index) => {
              const Icone = ICONES[alerte.niveau] || Info;
              return (
                <div key={`${alerte.titre}-${index}`} className={`border rounded-lg p-4 ${COULEURS[alerte.niveau]}`}>
                  <div className="flex items-start gap-3">
                    <Icone className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold">{alerte.titre}</p>
                      <p className="text-sm mt-1 opacity-90">{alerte.message}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="bg-white rounded-xl border shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-1">Seuils de déclenchement</h2>
        <p className="text-sm text-gray-600 mb-5">
          Ces valeurs sont utilisées pour calculer les alertes affichées ci-dessus.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Seuil impayés (GNF)
            </label>
            <input
              type="number"
              min={0}
              value={form.notification_seuil_impaye}
              onChange={(e) => setForm({ ...form, notification_seuil_impaye: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm text-black focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Jours avant échéance
            </label>
            <input
              type="number"
              min={1}
              value={form.notification_jours_echeance}
              onChange={(e) => setForm({ ...form, notification_jours_echeance: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 text-sm text-black focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>
        <div className="flex justify-end mt-5">
          <button
            onClick={enregistrer}
            disabled={saving}
            className="bg-blue-700 text-white px-5 py-2.5 rounded-lg flex items-center gap-2 hover:bg-blue-800 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Enregistrer les seuils
          </button>
        </div>
      </section>
    </div>
  );
}
