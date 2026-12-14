import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const categorieDeCle = (cle: string): string => {
  if (cle.startsWith("etablissement_")) return "identite";
  if (cle.startsWith("recu_")) return "recu";
  if (cle.startsWith("notification_")) return "notification";
  if (cle.startsWith("frais_")) return "frais";
  return "general";
};

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if ((session?.user as any)?.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const result = await query(
      `SELECT cle, valeur, description, categorie, updated_at
       FROM parametres_systeme
       ORDER BY categorie, cle`
    );
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Erreur GET paramètres système:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if ((session?.user as any)?.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const body = await request.json();
    const valeurs: Record<string, unknown> = body?.valeurs || {};
    const userId = (session.user as any)?.id || null;

    let count = 0;
    for (const [cle, valeur] of Object.entries(valeurs)) {
      if (!/^[a-z0-9_]+$/.test(cle)) continue;
      await query(
        `INSERT INTO parametres_systeme (cle, valeur, categorie, updated_at, updated_by)
         VALUES ($1, $2, $3, NOW(), $4)
         ON CONFLICT (cle) DO UPDATE
           SET valeur = EXCLUDED.valeur,
               updated_at = NOW(),
               updated_by = EXCLUDED.updated_by`,
        [cle, valeur == null ? "" : String(valeur), categorieDeCle(cle), userId]
      );
      count++;
    }

    return NextResponse.json({ success: true, count });
  } catch (error) {
    console.error("Erreur PUT paramètres système:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
