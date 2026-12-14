"use client";

import { useState, useEffect } from "react";
import { Calendar, CheckCircle, Plus, Trash2, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { ConfirmDialog } from "./Dialogs";

interface AnneeScolaire {
  id: number;
  libelle: string;
  date_debut: string;
  date_fin: string;
  est_active: boolean;
}

type DialogueAnnee = {
  type: "activer" | "supprimer";
  annee: AnneeScolaire;
};

export default function AnneesScolairesPanel() {
  const [annees, setAnnees] = useState<AnneeScolaire[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionEnCours, setActionEnCours] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [dialogue, setDialogue] = useState<DialogueAnnee | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [formData, setFormData] = useState({
    libelle: "",
    date_debut: "",
    date_fin: "",
    est_active: false,
  });

  const fetchAnnees = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/parametres");
      if (res.ok) setAnnees(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnees();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/parametres", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setShowForm(false);
        setFormData({ libelle: "", date_debut: "", date_fin: "", est_active: false });
        setMessage({ type: "ok", text: "Année scolaire ajoutée." });
        fetchAnnees();
      }
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    }
  };

  const handleSetActive = (id: number) => {
    const annee = annees.find((a) => a.id === id);
    if (annee) setDialogue({ type: "activer", annee });
  };

  const handleDelete = (id: number) => {
    const annee = annees.find((a) => a.id === id);
    if (annee) setDialogue({ type: "supprimer", annee });
  };

  const confirmerDialogue = async () => {
    if (!dialogue) return;
    setActionEnCours(true);
    setMessage(null);
    try {
      const res = dialogue.type === "activer"
        ? await fetch("/api/admin/parametres", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: dialogue.annee.id }),
          })
        : await fetch(`/api/admin/parametres?id=${dialogue.annee.id}`, { method: "DELETE" });

      if (!res.ok) throw new Error("Action impossible");
      setMessage({
        type: "ok",
        text: dialogue.type === "activer" ? "Année active mise à jour." : "Année scolaire supprimée.",
      });
      setDialogue(null);
      fetchAnnees();
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    } finally {
      setActionEnCours(false);
    }
  };

  return (
    <div className="space-y-5">
      {message && (
        <div
          className={`p-3 rounded-lg text-sm flex items-center gap-2 ${
            message.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {message.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <div className="p-6 border-b bg-gray-50">
          <h2 className="text-lg text-black font-bold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" /> Années scolaires
          </h2>
          <p className="text-sm text-gray-900 mt-1">
            Gérez les années académiques (une seule peut être active à la fois)
          </p>
        </div>

        <div className="p-6">
          <div className="flex justify-end mb-4">
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-800"
            >
              <Plus className="w-4 h-4" /> Ajouter une année
            </button>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b">
                <th className="pb-3 font-medium text-gray-900">Année scolaire</th>
                <th className="pb-3 font-medium text-gray-900">Période</th>
                <th className="pb-3 font-medium text-gray-900">Statut</th>
                <th className="pb-3 font-medium text-gray-900 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-600">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Chargement…
                  </td>
                </tr>
              ) : (
                annees.map((annee) => (
                  <tr key={annee.id} className="hover:bg-gray-50">
                    <td className="py-4 font-bold text-gray-900">{annee.libelle}</td>
                    <td className="py-4 text-sm text-gray-900">
                      {new Date(annee.date_debut).toLocaleDateString()} - {new Date(annee.date_fin).toLocaleDateString()}
                    </td>
                    <td className="py-4">
                      {annee.est_active ? (
                        <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold flex items-center w-max gap-1">
                          <CheckCircle className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="bg-gray-100 text-gray-900 px-3 py-1 rounded-full text-xs font-medium flex items-center w-max gap-1">
                          Archivée
                        </span>
                      )}
                    </td>
                    <td className="py-4 text-right">
                      {!annee.est_active && (
                        <button
                          onClick={() => handleSetActive(annee.id)}
                          className="text-blue-600 hover:underline text-sm mr-4"
                        >
                          Définir active
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(annee.id)}
                        className="text-red-600 hover:text-red-800 p-1"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b">
              <h2 className="text-lg font-bold text-black">Nouvelle année scolaire</h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Libellé (ex: 2026-2027)</label>
                <input
                  required
                  type="text"
                  value={formData.libelle}
                  onChange={(e) => setFormData({ ...formData, libelle: e.target.value })}
                  className="w-full border px-3 py-2 rounded-lg text-black"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Date de début</label>
                  <input
                    required
                    type="date"
                    value={formData.date_debut}
                    onChange={(e) => setFormData({ ...formData, date_debut: e.target.value })}
                    className="w-full border px-3 py-2 rounded-lg text-black"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-1">Date de fin</label>
                  <input
                    required
                    type="date"
                    value={formData.date_fin}
                    onChange={(e) => setFormData({ ...formData, date_fin: e.target.value })}
                    className="w-full border px-3 py-2 rounded-lg text-black"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="active"
                  checked={formData.est_active}
                  onChange={(e) => setFormData({ ...formData, est_active: e.target.checked })}
                />
                <label htmlFor="active" className="text-sm text-gray-900">
                  Définir comme année active par défaut
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 text-gray-900"
                >
                  Annuler
                </button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={dialogue !== null}
        titre={dialogue?.type === "activer" ? "Définir l'année active" : "Supprimer l'année scolaire"}
        message={
          dialogue ? (
            dialogue.type === "activer" ? (
              <>Définir <strong>{dialogue.annee.libelle}</strong> comme l&apos;année active par défaut ?</>
            ) : (
              <>Supprimer l&apos;année <strong>{dialogue.annee.libelle}</strong> ? Cette action est définitive.</>
            )
          ) : null
        }
        confirmLabel={dialogue?.type === "activer" ? "Définir active" : "Supprimer"}
        danger={dialogue?.type === "supprimer"}
        loading={actionEnCours}
        onConfirm={confirmerDialogue}
        onCancel={() => setDialogue(null)}
      />
    </div>
  );
}
