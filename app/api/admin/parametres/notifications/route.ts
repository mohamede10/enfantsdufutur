import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

type Alerte = {
  niveau: "danger" | "warning" | "info" | "success";
  titre: string;
  message: string;
};

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if ((session?.user as any)?.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const paramRes = await query(
      `SELECT cle, valeur FROM parametres_systeme
       WHERE cle IN ('notification_seuil_impaye', 'notification_jours_echeance')`
    );
    const params: Record<string, string> = {};
    for (const row of paramRes.rows) params[row.cle] = row.valeur;
    const seuil = Number(params.notification_seuil_impaye) || 100000;
    const jours = Number(params.notification_jours_echeance) || 7;

    const impayesRes = await query(
      `SELECT COALESCE(SUM(montant), 0) AS total, COUNT(*) AS nb
       FROM echeances_paiement
       WHERE statut IN ('en_attente', 'partiel')`
    );
    const totalImpayes = Number(impayesRes.rows[0]?.total) || 0;
    const nbImpayes = Number(impayesRes.rows[0]?.nb) || 0;

    const prochesRes = await query(
      `SELECT COUNT(*) AS nb FROM echeances_paiement
       WHERE statut IN ('en_attente', 'partiel')
         AND date_echeance BETWEEN CURRENT_DATE AND CURRENT_DATE + $1::integer`,
      [jours]
    );
    const nbProches = Number(prochesRes.rows[0]?.nb) || 0;

    const anneeRes = await query(
      `SELECT libelle, date_fin FROM annees_scolaires WHERE est_active = true ORDER BY id DESC LIMIT 1`
    );
    const annee = anneeRes.rows[0];

    const alertes: Alerte[] = [];
    if (totalImpayes >= seuil) {
      alertes.push({
        niveau: "danger",
        titre: "Impayés élevés",
        message: `${nbImpayes} échéance(s) en attente pour ${totalImpayes.toLocaleString("fr-FR")} GNF (seuil : ${seuil.toLocaleString("fr-FR")} GNF).`,
      });
    } else if (nbImpayes > 0) {
      alertes.push({
        niveau: "warning",
        titre: "Échéances en attente",
        message: `${nbImpayes} échéance(s) pour ${totalImpayes.toLocaleString("fr-FR")} GNF.`,
      });
    } else {
      alertes.push({
        niveau: "success",
        titre: "Aucun impayé",
        message: "Toutes les échéances sont réglées.",
      });
    }

    if (nbProches > 0) {
      alertes.push({
        niveau: "warning",
        titre: "Échéances proches",
        message: `${nbProches} échéance(s) arrivent à échéance dans les ${jours} prochains jours.`,
      });
    }

    if (!annee) {
      alertes.push({
        niveau: "danger",
        titre: "Aucune année active",
        message: "Définissez une année scolaire active dans les paramètres.",
      });
    } else {
      const joursRestants = Math.ceil(
        (new Date(annee.date_fin).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      if (joursRestants <= jours) {
        alertes.push({
          niveau: "info",
          titre: "Fin d'année scolaire",
          message: `L'année ${annee.libelle} se termine dans ${Math.max(0, joursRestants)} jour(s).`,
        });
      }
    }

    return NextResponse.json({ seuil, jours, alertes });
  } catch (error) {
    console.error("Erreur alertes paramètres:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
