import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { execFile, spawn } from "child_process";
import { promisify } from "util";

export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

function connectionString() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL manquante");
  // Prisma ajoute parfois ?schema=public, que psql/pg_dump ne comprennent pas.
  const url = new URL(raw);
  url.searchParams.delete("schema");
  return url.toString();
}

async function estAdmin() {
  const session = await getServerSession(authOptions);
  return (session?.user as any)?.role === "SUPER_ADMIN";
}

export async function GET() {
  try {
    if (!(await estAdmin())) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const pgDump = process.env.PG_DUMP_PATH || "pg_dump";
    const { stdout } = await execFileAsync(
      pgDump,
      [connectionString(), "--no-owner", "--no-privileges", "--clean", "--if-exists", "--format=plain"],
      { maxBuffer: 300 * 1024 * 1024, timeout: 180000 }
    );

    const stamp = new Date().toISOString().replace(/[:T]/g, "_").slice(0, 16);
    return new NextResponse(stdout, {
      status: 200,
      headers: {
        "Content-Type": "application/sql; charset=utf-8",
        "Content-Disposition": `attachment; filename="eief_dump_${stamp}.sql"`,
      },
    });
  } catch (error) {
    console.error("Erreur export sauvegarde:", error);
    return NextResponse.json(
      { error: "Export impossible : " + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await estAdmin())) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }
    const body = await request.json();
    const sql = typeof body?.sql === "string" ? body.sql : "";
    if (!sql.trim()) {
      return NextResponse.json({ error: "Fichier SQL vide" }, { status: 400 });
    }
    if (body?.confirmation !== "RESTAURER") {
      return NextResponse.json({ error: "Confirmation requise" }, { status: 400 });
    }

    const psql = process.env.PG_PSQL_PATH || "psql";
    const result = await new Promise<{ code: number; stderr: string }>((resolve) => {
      const child = spawn(psql, [connectionString(), "-v", "ON_ERROR_STOP=1", "-q", "-f", "-"], {
        env: process.env,
      });
      if (!child.stdin || !child.stderr) {
        resolve({ code: 1, stderr: "Flux d'entrée/sortie indisponible pour psql." });
        return;
      }
      let stderr = "";
      child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
      child.on("error", (err) => resolve({ code: 1, stderr: err.message }));
      child.on("close", (code) => resolve({ code: code ?? 1, stderr }));
      child.stdin.write(sql);
      child.stdin.end();
    });

    if (result.code !== 0) {
      return NextResponse.json(
        { error: "Restauration échouée : " + result.stderr.slice(-2000) },
        { status: 500 }
      );
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur restauration sauvegarde:", error);
    return NextResponse.json(
      { error: "Restauration impossible : " + (error as Error).message },
      { status: 500 }
    );
  }
}
