import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import bcrypt from "bcryptjs";

export const ROLES = [
  "SUPER_ADMIN",
  "COMPTABLE",
  "DIRECTEUR_GENERAL",
  "DIRECTEUR",
  "DIRECTEUR_ETUDES",
  "ENSEIGNANT",
  "PARENT",
  "ELEVE",
  "ADMIN_CANTINE",
  "ADMIN_TRANSPORT",
  "ADMIN_BIBLIOTHEQUE",
  "ADMIN_LIBRAIRIE",
];

async function getAdmin(request?: NextRequest) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;
  if (role !== "SUPER_ADMIN") return null;
  return { id: (session.user as any)?.id, role };
}

export async function GET() {
  try {
    if (!(await getAdmin())) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const result = await query(
      `SELECT id, email, prenom, nom, telephone, role, est_actif,
              derniere_connexion, created_at, photo_url
       FROM utilisateurs
       WHERE deleted_at IS NULL
       ORDER BY role, nom, prenom`
    );
    return NextResponse.json({ utilisateurs: result.rows, roles: ROLES });
  } catch (error) {
    console.error("Erreur GET utilisateurs paramètres:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

    const body = await request.json();
    const { email, password, prenom, nom, telephone, role, est_actif } = body;
    if (!email || !password || !prenom || !nom || !role) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 });
    }
    if (!ROLES.includes(role)) {
      return NextResponse.json({ error: "Rôle invalide" }, { status: 400 });
    }

    const existe = await query(`SELECT id FROM utilisateurs WHERE email = $1 AND deleted_at IS NULL`, [email]);
    if (existe.rows.length > 0) {
      return NextResponse.json({ error: "Cet email existe déjà" }, { status: 409 });
    }

    const hashed = await bcrypt.hash(String(password), 10);
    const result = await query(
      `INSERT INTO utilisateurs (email, password, prenom, nom, telephone, role, est_actif)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id, email, prenom, nom, telephone, role, est_actif`,
      [email, hashed, prenom, nom, telephone || null, role, est_actif !== false]
    );
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error("Erreur POST utilisateur paramètres:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

    const body = await request.json();
    const { id, role, est_actif, password, prenom, nom, telephone } = body;
    if (!id) return NextResponse.json({ error: "ID manquant" }, { status: 400 });

    // Sécurité : on ne peut pas se retirer les droits SUPER_ADMIN soi-même.
    if (Number(id) === Number(admin.id) && (role && role !== "SUPER_ADMIN" || est_actif === false)) {
      return NextResponse.json({ error: "Vous ne pouvez pas modifier votre propre accès administrateur" }, { status: 400 });
    }

    const champs: string[] = [];
    const valeurs: any[] = [];
    const ajouter = (col: string, val: any) => {
      valeurs.push(val);
      champs.push(`${col} = $${valeurs.length}`);
    };

    if (role) {
      if (!ROLES.includes(role)) return NextResponse.json({ error: "Rôle invalide" }, { status: 400 });
      ajouter("role", role);
    }
    if (typeof est_actif === "boolean") ajouter("est_actif", est_actif);
    if (prenom) ajouter("prenom", prenom);
    if (nom) ajouter("nom", nom);
    if (telephone !== undefined) ajouter("telephone", telephone || null);
    if (password) {
      const hashed = await bcrypt.hash(String(password), 10);
      ajouter("password", hashed);
    }

    if (champs.length === 0) {
      return NextResponse.json({ error: "Aucune modification" }, { status: 400 });
    }
    valeurs.push(id);
    await query(
      `UPDATE utilisateurs SET ${champs.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = $${valeurs.length}`,
      valeurs
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur PUT utilisateur paramètres:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await getAdmin(request);
    if (!admin) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID manquant" }, { status: 400 });
    if (Number(id) === Number(admin.id)) {
      return NextResponse.json({ error: "Vous ne pouvez pas supprimer votre propre compte" }, { status: 400 });
    }
    await query(`UPDATE utilisateurs SET deleted_at = NOW(), est_actif = false WHERE id = $1`, [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur DELETE utilisateur paramètres:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
