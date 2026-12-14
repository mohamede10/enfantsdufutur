import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

async function estAdmin(request?: NextRequest) {
  const session = await getServerSession(authOptions);
  return (session?.user as any)?.role === "SUPER_ADMIN";
}

export async function GET() {
  try {
    if (!(await estAdmin())) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const result = await query(
      `SELECT f.*, a.libelle AS annee_libelle
       FROM frais_scolaires f
       LEFT JOIN annees_scolaires a ON a.id = f.annee_scolaire_id
       ORDER BY a.date_debut DESC NULLS LAST, f.type_frais, f.id`
    );
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Erreur GET barème frais:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await estAdmin(request))) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const body = await request.json();
    const result = await query(
      `INSERT INTO frais_scolaires
        (nom, type_frais, montant, obligatoire, frequence, niveau, annee_scolaire_id, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [
        body.nom || null,
        body.type_frais,
        Number(body.montant) || 0,
        body.obligatoire !== false,
        body.frequence || "annuel",
        body.niveau || null,
        body.annee_scolaire_id ? Number(body.annee_scolaire_id) : null,
        body.description || null,
      ]
    );
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error("Erreur POST barème frais:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (!(await estAdmin(request))) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const body = await request.json();
    if (!body.id) {
      return NextResponse.json({ error: "ID manquant" }, { status: 400 });
    }
    const result = await query(
      `UPDATE frais_scolaires SET
        nom = $2, type_frais = $3, montant = $4, obligatoire = $5,
        frequence = $6, niveau = $7, annee_scolaire_id = $8, description = $9
       WHERE id = $1 RETURNING *`,
      [
        body.id,
        body.nom || null,
        body.type_frais,
        Number(body.montant) || 0,
        body.obligatoire !== false,
        body.frequence || "annuel",
        body.niveau || null,
        body.annee_scolaire_id ? Number(body.annee_scolaire_id) : null,
        body.description || null,
      ]
    );
    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error("Erreur PUT barème frais:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!(await estAdmin(request))) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID manquant" }, { status: 400 });
    await query(`DELETE FROM frais_scolaires WHERE id = $1`, [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur DELETE barème frais:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
