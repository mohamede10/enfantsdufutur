/**
 * Helper pour les routes /api/parent/*.
 * - PARENT connecté : résout son parent_id.
 * - ADMIN/COMPTABLE : peut consulter le compte d'un parent via ?parentId=... ou cookie active_parent_id.
 */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";

export interface ParentAuthResult {
  parentId?: number;
  userRole?: string;
  userId?: number;
  isImpersonating?: boolean;
  error?: NextResponse;
}

const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN", "DIRECTEUR_GENERAL", "DIRECTEUR", "COMPTABLE"];

export async function getParentSession(req: NextRequest): Promise<ParentAuthResult> {
  const session = await getServerSession(authOptions);
  if (!session) {
    return { error: NextResponse.json({ error: "Non authentifié" }, { status: 401 }) };
  }

  const userRole = (session.user as any).role as string;
  const userId = (session.user as any).id;
  const isParent = userRole === "PARENT";
  const isAdmin = ADMIN_ROLES.includes(userRole);

  if (!isParent && !isAdmin) {
    return { error: NextResponse.json({ error: "Non autorisé" }, { status: 403 }) };
  }

  if (isAdmin) {
    const parentIdParam = req.nextUrl.searchParams.get("parentId") || req.cookies.get("active_parent_id")?.value;
    if (!parentIdParam) {
      return { error: NextResponse.json({ error: "Paramètre parentId requis" }, { status: 400 }) };
    }
    const parentId = parseInt(parentIdParam, 10);
    if (Number.isNaN(parentId)) {
      return { error: NextResponse.json({ error: "ID parent invalide" }, { status: 400 }) };
    }
    const exists = await query(`SELECT id FROM parents WHERE id = $1`, [parentId]);
    if (exists.rows.length === 0) {
      return { error: NextResponse.json({ error: "Parent introuvable" }, { status: 404 }) };
    }
    return { parentId, userRole, userId, isImpersonating: true };
  }

  const parentResult = await query(
    `SELECT id FROM parents WHERE utilisateur_id = (SELECT id FROM utilisateurs WHERE email = $1)`,
    [session.user?.email]
  );
  if (parentResult.rows.length === 0) {
    return { error: NextResponse.json({ error: "Parent non trouvé" }, { status: 404 }) };
  }
  return { parentId: parentResult.rows[0].id, userRole, userId, isImpersonating: false };
}
