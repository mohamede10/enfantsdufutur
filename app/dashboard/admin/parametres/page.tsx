"use client";

import { useState } from "react";
import {
  Settings, Building2, CalendarDays, Wallet, Users,
  Database, Receipt, Bell,
} from "lucide-react";

import ParametresGeneraux from "@/components/parametres/ParametresGeneraux";
import AnneesScolairesPanel from "@/components/parametres/AnneesScolairesPanel";
import FraisPanel from "@/components/parametres/FraisPanel";
import UtilisateursPanel from "@/components/parametres/UtilisateursPanel";
import SauvegardePanel from "@/components/parametres/SauvegardePanel";
import AlertesPanel from "@/components/parametres/AlertesPanel";

type Onglet =
  | "general"
  | "annees"
  | "frais"
  | "utilisateurs"
  | "sauvegarde"
  | "recus"
  | "alertes";

const ONGLETS: Array<{ id: Onglet; label: string; icone: typeof Settings }> = [
  { id: "general", label: "Général", icone: Building2 },
  { id: "annees", label: "Années scolaires", icone: CalendarDays },
  { id: "frais", label: "Barème des frais", icone: Wallet },
  { id: "utilisateurs", label: "Utilisateurs & rôles", icone: Users },
  { id: "sauvegarde", label: "Sauvegarde / restauration", icone: Database },
  { id: "recus", label: "Modèles de reçus", icone: Receipt },
  { id: "alertes", label: "Notifications / alertes", icone: Bell },
];

export default function ParametresPage() {
  const [onglet, setOnglet] = useState<Onglet>("general");

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-blue-700" /> Paramètres système
        </h1>
        <p className="text-gray-600">
          Configuration de l&apos;établissement, des accès, des frais et des documents.
        </p>
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="flex gap-1 overflow-x-auto border-b bg-gray-50 px-3 py-2" role="tablist">
          {ONGLETS.map(({ id, label, icone: Icone }) => {
            const actif = onglet === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={actif}
                onClick={() => setOnglet(id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm whitespace-nowrap transition ${
                  actif
                    ? "bg-blue-700 text-white font-bold shadow-sm"
                    : "text-gray-700 hover:bg-white hover:text-blue-700"
                }`}
              >
                <Icone className="w-4 h-4" />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div role="tabpanel" className="pb-8">
        {onglet === "general" && <ParametresGeneraux section="identite" />}
        {onglet === "annees" && <AnneesScolairesPanel />}
        {onglet === "frais" && <FraisPanel />}
        {onglet === "utilisateurs" && <UtilisateursPanel />}
        {onglet === "sauvegarde" && <SauvegardePanel />}
        {onglet === "recus" && <ParametresGeneraux section="recu" />}
        {onglet === "alertes" && <AlertesPanel />}
      </div>
    </div>
  );
}
