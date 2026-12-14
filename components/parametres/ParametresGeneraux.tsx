"use client";

import { useEffect, useState } from "react";
import { Save, Building2, Receipt, Loader2, CheckCircle, AlertTriangle } from "lucide-react";

type Parametre = { cle: string; valeur: string | null; description: string | null; categorie: string };
type Section = "identite" | "recu" | "tout";

const CLES_IDENTITE = [
  "etablissement_nom",
  "etablissement_sigle",
  "etablissement_logo",
  "etablissement_adresse",
  "etablissement_telephone",
  "etablissement_email",
  "devise",
];

const CLES_RECU = [
  "recu_prefixe",
  "recu_pied_page",
  "recu_signature",
];

const CLES = [...CLES_IDENTITE, ...CLES_RECU];

export default function ParametresGeneraux({ section = "tout" }: { section?: Section }) {
  const cles = section === "identite" ? CLES_IDENTITE : section === "recu" ? CLES_RECU : CLES;
  const [form, setForm] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    const charger = async () => {
      try {
        const res = await fetch("/api/admin/parametres/systeme");
        if (!res.ok) throw new Error("Erreur de chargement");
        const data: Parametre[] = await res.json();
        const valeurs: Record<string, string> = {};
        for (const row of data) valeurs[row.cle] = row.valeur || "";
        setForm(valeurs);
      } catch (e) {
        setMessage({ type: "err", text: (e as Error).message });
      } finally {
        setLoading(false);
      }
    };
    charger();
  }, []);

  const enregistrer = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const valeurs: Record<string, string> = {};
      for (const cle of cles) valeurs[cle] = form[cle] || "";
      const res = await fetch("/api/admin/parametres/systeme", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ valeurs }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Enregistrement impossible");
      setMessage({ type: "ok", text: "Paramètres enregistrés." });
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const champ = (cle: string, label: string, placeholder = "") => (
    <div key={cle}>
      <label className="block text-xs font-semibold text-gray-700 mb-1">{label}</label>
      <input
        value={form[cle] || ""}
        placeholder={placeholder}
        onChange={(e) => setForm({ ...form, [cle]: e.target.value })}
        className="w-full border rounded-lg px-3 py-2 text-sm text-black focus:ring-2 focus:ring-blue-500 outline-none"
      />
    </div>
  );

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-600 flex justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Chargement…
      </div>
    );
  }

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

      {(section === "tout" || section === "identite") && (
        <section className="bg-white rounded-xl border shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-1">
            <Building2 className="w-5 h-5 text-blue-600" /> Identité de l&apos;établissement
          </h2>
          <p className="text-sm text-gray-600 mb-5">
            Ces informations sont utilisées dans l&apos;interface et sur les documents.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {champ("etablissement_nom", "Nom complet")}
            {champ("etablissement_sigle", "Sigle", "EIEF")}
            {champ("etablissement_adresse", "Adresse")}
            {champ("etablissement_telephone", "Téléphones")}
            {champ("etablissement_email", "Email")}
            {champ("devise", "Devise", "GNF")}
            <div className="md:col-span-2">
              {champ("etablissement_logo", "Chemin ou URL du logo", "/img/logo.jpg")}
              <div className="mt-3 flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={form.etablissement_logo || "/img/logo.jpg"}
                  alt="Aperçu du logo"
                  className="w-12 h-12 rounded-lg object-cover border bg-white"
                />
                <div>
                  <p className="text-sm font-bold text-gray-900">{form.etablissement_sigle || "EIEF"}</p>
                  <p className="text-xs text-gray-600">{form.etablissement_nom}</p>
                  <p className="text-xs text-gray-500">{form.etablissement_adresse}</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {(section === "tout" || section === "recu") && (
        <section className="bg-white rounded-xl border shadow-sm p-6">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-1">
            <Receipt className="w-5 h-5 text-indigo-600" /> Modèle de reçu
          </h2>
          <p className="text-sm text-gray-600 mb-5">
            En-tête, numérotation et pied de page des reçus de paiement.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {champ("recu_prefixe", "Préfixe des numéros", "REC")}
            {champ("recu_signature", "Signataire")}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Note en bas de reçu</label>
              <textarea
                rows={2}
                value={form.recu_pied_page || ""}
                onChange={(e) => setForm({ ...form, recu_pied_page: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm text-black focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
        </section>
      )}

      <div className="flex justify-end">
        <button
          onClick={enregistrer}
          disabled={saving}
          className="bg-blue-700 text-white px-5 py-2.5 rounded-lg flex items-center gap-2 hover:bg-blue-800 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Enregistrer les paramètres
        </button>
      </div>
    </div>
  );
}
