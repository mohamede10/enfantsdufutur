"use client";

import { useEffect, useState } from "react";
import {
  Users, Plus, ShieldCheck, KeyRound, Power, Trash2,
  Loader2, CheckCircle, AlertTriangle,
} from "lucide-react";
import { ConfirmDialog, PromptDialog } from "./Dialogs";

type DialogueUtilisateur = {
  type: "desactiver" | "archiver";
  utilisateur: Utilisateur;
};

interface Utilisateur {
  id: number;
  email: string;
  prenom: string;
  nom: string;
  telephone: string | null;
  role: string;
  est_actif: boolean;
  derniere_connexion: string | null;
  created_at: string;
  photo_url: string | null;
}

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super administrateur",
  COMPTABLE: "Comptable",
  DIRECTEUR_GENERAL: "Directeur général",
  DIRECTEUR: "Directeur",
  DIRECTEUR_ETUDES: "Directeur des études",
  ENSEIGNANT: "Enseignant",
  PARENT: "Parent",
  ELEVE: "Élève",
  ADMIN_CANTINE: "Admin cantine",
  ADMIN_TRANSPORT: "Admin transport",
  ADMIN_BIBLIOTHEQUE: "Admin bibliothèque",
  ADMIN_LIBRAIRIE: "Admin librairie",
};

const VIDE = {
  email: "",
  password: "",
  prenom: "",
  nom: "",
  telephone: "",
  role: "COMPTABLE",
  est_actif: true,
};

export default function UtilisateursPanel() {
  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...VIDE });
  const [dialogue, setDialogue] = useState<DialogueUtilisateur | null>(null);
  const [motDePasseUtilisateur, setMotDePasseUtilisateur] = useState<Utilisateur | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const charger = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/parametres/utilisateurs");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur de chargement");
      setUtilisateurs(data.utilisateurs || []);
      setRoles(data.roles || []);
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    charger();
  }, []);

  const envoyer = async (method: string, body: Record<string, unknown>, successText: string) => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/parametres/utilisateurs", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      setMessage({ type: "ok", text: successText });
      await charger();
      return true;
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const creer = async () => {
    const ok = await envoyer("POST", form, "Utilisateur créé.");
    if (ok) {
      setForm({ ...VIDE });
      setShowForm(false);
    }
  };

  const changerRole = async (u: Utilisateur, role: string) => {
    await envoyer("PUT", { id: u.id, role }, "Rôle mis à jour.");
  };

  const basculerActif = (u: Utilisateur) => {
    if (!u.est_actif) {
      void envoyer("PUT", { id: u.id, est_actif: true }, "Compte activé.");
      return;
    }
    setDialogue({ type: "desactiver", utilisateur: u });
  };

  const confirmerDialogue = async () => {
    if (!dialogue) return;
    if (dialogue.type === "desactiver") {
      const ok = await envoyer(
        "PUT",
        { id: dialogue.utilisateur.id, est_actif: false },
        "Compte désactivé."
      );
      if (ok) setDialogue(null);
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/parametres/utilisateurs?id=${dialogue.utilisateur.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur");
      setMessage({ type: "ok", text: "Compte archivé." });
      setDialogue(null);
      await charger();
    } catch (e) {
      setMessage({ type: "err", text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const confirmerMotDePasse = async (nouveau: string) => {
    if (!motDePasseUtilisateur) return;
    const ok = await envoyer(
      "PUT",
      { id: motDePasseUtilisateur.id, password: nouveau },
      "Mot de passe réinitialisé."
    );
    if (ok) setMotDePasseUtilisateur(null);
  };

  const formatDate = (value?: string | null) =>
    value ? new Date(value).toLocaleDateString("fr-FR") : "—";

  return (
    <div className="space-y-5">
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

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="p-5 border-b bg-gray-50 flex flex-wrap justify-between items-center gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" /> Utilisateurs &amp; rôles
            </h2>
            <p className="text-sm text-gray-600">{utilisateurs.length} compte(s) actif(s) ou archivé(s)</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-800"
          >
            <Plus className="w-4 h-4" /> Nouvel utilisateur
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b text-xs uppercase text-gray-600">
                <th className="p-4">Utilisateur</th>
                <th className="p-4">Rôle</th>
                <th className="p-4">Statut</th>
                <th className="p-4">Dernière connexion</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-600">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Chargement…
                  </td>
                </tr>
              ) : utilisateurs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-600">Aucun utilisateur.</td>
                </tr>
              ) : (
                utilisateurs.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="p-4">
                      <p className="font-bold text-gray-900">{u.prenom} {u.nom}</p>
                      <p className="text-xs text-gray-600">{u.email}</p>
                      {u.telephone && <p className="text-xs text-gray-500">{u.telephone}</p>}
                    </td>
                    <td className="p-4">
                      <select
                        value={u.role}
                        disabled={saving}
                        onChange={(e) => changerRole(u, e.target.value)}
                        className="border rounded-lg px-2 py-1.5 text-sm text-gray-900 bg-white"
                      >
                        {roles.map((role) => (
                          <option key={role} value={role}>{ROLE_LABELS[role] || role}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-4">
                      {u.est_actif ? (
                        <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">
                          <ShieldCheck className="w-3 h-3" /> Actif
                        </span>
                      ) : (
                        <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs font-medium">
                          Inactif
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-sm text-gray-700">{formatDate(u.derniere_connexion)}</td>
                    <td className="p-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => basculerActif(u)}
                        disabled={saving}
                        className="text-blue-600 hover:text-blue-800 p-1.5"
                        title={u.est_actif ? "Désactiver" : "Activer"}
                      >
                        <Power className="w-4 h-4 inline" />
                      </button>
                      <button
                        onClick={() => setMotDePasseUtilisateur(u)}
                        disabled={saving}
                        className="text-amber-600 hover:text-amber-800 p-1.5"
                        title="Réinitialiser le mot de passe"
                      >
                        <KeyRound className="w-4 h-4 inline" />
                      </button>
                      <button
                        onClick={() => setDialogue({ type: "archiver", utilisateur: u })}
                        disabled={saving}
                        className="text-red-600 hover:text-red-800 p-1.5"
                        title="Archiver le compte"
                      >
                        <Trash2 className="w-4 h-4 inline" />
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
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <h3 className="text-lg font-bold text-gray-900">Nouvel utilisateur</h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Prénom</label>
                  <input
                    value={form.prenom}
                    onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Nom</label>
                  <input
                    value={form.nom}
                    onChange={(e) => setForm({ ...form, nom: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Mot de passe</label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Téléphone</label>
                  <input
                    value={form.telephone}
                    onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Rôle</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm text-black"
                >
                  {roles.map((role) => (
                    <option key={role} value={role}>{ROLE_LABELS[role] || role}</option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-900">
                <input
                  type="checkbox"
                  checked={form.est_actif}
                  onChange={(e) => setForm({ ...form, est_actif: e.target.checked })}
                />
                Compte actif
              </label>
            </div>
            <div className="p-6 border-t flex justify-end gap-3">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border rounded-lg text-gray-900"
              >
                Annuler
              </button>
              <button
                onClick={creer}
                disabled={saving || !form.email || !form.password || !form.prenom || !form.nom}
                className="px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50"
              >
                Créer l&apos;utilisateur
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={dialogue !== null}
        titre={
          dialogue?.type === "desactiver"
            ? "Désactiver ce compte ?"
            : "Archiver ce compte ?"
        }
        message={
          dialogue ? (
            <>
              Le compte de <strong>{dialogue.utilisateur.prenom} {dialogue.utilisateur.nom}</strong>{" "}
              {dialogue.type === "desactiver"
                ? "ne pourra plus se connecter tant qu'il n'est pas réactivé."
                : "sera archivé et ne pourra plus se connecter."}
            </>
          ) : null
        }
        confirmLabel={dialogue?.type === "desactiver" ? "Désactiver" : "Archiver"}
        danger
        loading={saving}
        onConfirm={confirmerDialogue}
        onCancel={() => setDialogue(null)}
      />

      <PromptDialog
        open={motDePasseUtilisateur !== null}
        titre="Réinitialiser le mot de passe"
        message={
          motDePasseUtilisateur
            ? `Nouveau mot de passe pour ${motDePasseUtilisateur.prenom} ${motDePasseUtilisateur.nom}.`
            : ""
        }
        label="Nouveau mot de passe (8 caractères minimum)"
        placeholder="Saisissez le nouveau mot de passe"
        minLength={8}
        confirmLabel="Réinitialiser"
        loading={saving}
        onConfirm={confirmerMotDePasse}
        onCancel={() => setMotDePasseUtilisateur(null)}
      />
    </div>
  );
}
