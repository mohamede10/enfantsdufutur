import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

// Paramètres nécessaires à l'affichage des reçus (identité + modèle).
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const result = await query(
      `SELECT cle, valeur FROM parametres_systeme
       WHERE cle LIKE 'etablissement_%'
          OR cle LIKE 'recu_%'
          OR cle = 'devise'`
    );

    const valeurs: Record<string, string> = {};
    for (const row of result.rows) valeurs[row.cle] = row.valeur || "";
    return NextResponse.json(valeurs);
  } catch (error) {
    console.error("Erreur paramètres publics:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
