"use client";

import { useEffect, useState } from "react";
import { Wallet, Plus, Pencil, Trash2, Loader2, CheckCircle, AlertTriangle } from "lucide-react";
import { ConfirmDialog } from "./Dialogs";

interface Frais {
  id?: number;
  nom: string | null;
  type_frais: string;
  montant: number;
  obligatoire: boolean;
  frequence: string;
  niveau: string | null;
  annee_scolaire_id: number | null;
  description: string | null;
  annee_libelle?: string | null;
}

interface Annee { id: number; libelle: string }

const TYPES = ["inscription", "scolarite", "cantine", "transport", "fournitures", "librairie"];
const VIDE: Frais = {
  nom: "",
  type_frais: "inscription",
  montant: 0,
  obligatoire: true,
  frequence: "annuel",
  niveau: "",
  annee_scolaire_id: null,
  description: "",
};

export default function FraisPanel() {
  const [frais, setFrais] = useState<Frais[]>([]);
  const [annees, setAnnees] = useState<Annee[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<Frais | null>(null);
  const [fraisASupprimer, setFraisASupprimer] = useState<Frais | null>(null);
  const [suppressionEnCours, setSuppressionEnCours] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const charger = async () => {
    setLoading(true);
    try {
      const [f, a] = await Promise.all([
        fetch("/api/admin/parametres/frais"),
        fetch("/api/admin/parametres"),
      ]);
      if (f.ok) setFrais(await f.json());
      if (a.ok) setAnnees(await a.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { charger(); }, []);

  const enregistrer = async () => {
    if (!form) return;
    setMessage(null);
    try {
      const res = await fetch("/api/admin/parametres/frais", {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      setMessage({ type: "ok", text: "Frais enregistrés." });
      setForm(null);
      charger();
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    }
  };

  const confirmerSuppression = async () => {
    if (!fraisASupprimer?.id) return;
    setSuppressionEnCours(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/parametres/frais?id=${fraisASupprimer.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Suppression impossible");
      setMessage({ type: "ok", text: "Tarif supprimé." });
      setFraisASupprimer(null);
      charger();
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    } finally {
      setSuppressionEnCours(false);
    }
  };

  return (
    <div className="space-y-5">
      {message && (
        <div className={`p-3 rounded-lg text-sm flex items-center gap-2 ${message.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          {message.type === "ok" ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="p-5 border-b bg-gray-50 flex justify-between items-center gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-emerald-600" /> Barème des frais
            </h2>
            <p className="text-sm text-gray-600">Tarifs de référence par type de prestation.</p>
          </div>
          <button
            onClick={() => setForm({ ...VIDE })}
            className="bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Ajouter
          </button>
        </div>

        <table className="w-full text-left">
          <thead>
            <tr className="border-b text-xs uppercase text-gray-600">
              <th className="p-4">Désignation</th>
              <th className="p-4">Type</th>
              <th className="p-4 text-right">Montant</th>
              <th className="p-4">Fréquence</th>
              <th className="p-4">Année</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr><td colSpan={6} className="p-8 text-center text-gray-600"><Loader2 className="w-4 h-4 animate-spin inline mr-2" />Chargement…</td></tr>
            ) : frais.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-gray-600">Aucun tarif configuré. Cliquez sur « Ajouter ».</td></tr>
            ) : (
              frais.map((f) => (
                <tr key={f.id} className="hover:bg-gray-50">
                  <td className="p-4 font-medium text-gray-900">{f.nom || "—"}</td>
                  <td className="p-4 text-sm text-gray-700">{f.type_frais}</td>
                  <td className="p-4 text-right font-bold text-gray-900">{Number(f.montant).toLocaleString("fr-FR")} GNF</td>
                  <td className="p-4 text-sm text-gray-700">{f.frequence}</td>
                  <td className="p-4 text-sm text-gray-700">{f.annee_libelle || "—"}</td>
                  <td className="p-4 text-right whitespace-nowrap">
                    <button onClick={() => setForm({ ...f })} className="text-blue-600 hover:underline p-1" title="Modifier">
                      <Pencil className="w-4 h-4 inline" />
                    </button>
                    <button onClick={() => setFraisASupprimer(f)} className="text-red-600 hover:text-red-800 p-1" title="Supprimer">
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {form && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <h3 className="text-lg font-bold text-gray-900">{form.id ? "Modifier le tarif" : "Nouveau tarif"}</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Désignation</label>
                <input
                  value={form.nom || ""}
                  onChange={(e) => setForm({ ...form, nom: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Type de frais</label>
                  <select
                    value={form.type_frais}
                    onChange={(e) => setForm({ ...form, type_frais: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  >
                    {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Montant (GNF)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.montant}
                    onChange={(e) => setForm({ ...form, montant: Number(e.target.value) })}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Fréquence</label>
                  <select
                    value={form.frequence}
                    onChange={(e) => setForm({ ...form, frequence: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  >
                    <option value="annuel">Annuel</option>
                    <option value="mensuel">Mensuel</option>
                    <option value="trimestriel">Trimestriel</option>
                    <option value="unique">Unique</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Année scolaire</label>
                  <select
                    value={form.annee_scolaire_id || ""}
                    onChange={(e) => setForm({ ...form, annee_scolaire_id: e.target.value ? Number(e.target.value) : null })}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  >
                    <option value="">Aucune</option>
                    {annees.map((a) => <option key={a.id} value={a.id}>{a.libelle}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Niveau (optionnel)</label>
                <input
                  value={form.niveau || ""}
                  onChange={(e) => setForm({ ...form, niveau: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description || ""}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-900">
                <input
                  type="checkbox"
                  checked={form.obligatoire}
                  onChange={(e) => setForm({ ...form, obligatoire: e.target.checked })}
                />
                Frais obligatoire
              </label>
            </div>
            <div className="p-6 border-t flex justify-end gap-3">
              <button onClick={() => setForm(null)} className="px-4 py-2 border rounded-lg text-gray-900">Annuler</button>
              <button onClick={enregistrer} className="px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800">Enregistrer</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={fraisASupprimer !== null}
        titre="Supprimer ce tarif ?"
        message={
          fraisASupprimer ? (
            <>Le tarif <strong>{fraisASupprimer.nom || fraisASupprimer.type_frais}</strong> sera supprimé.</>
          ) : null
        }
        confirmLabel="Supprimer"
        danger
        loading={suppressionEnCours}
        onConfirm={confirmerSuppression}
        onCancel={() => setFraisASupprimer(null)}
      />
    </div>
  );
}
