// middleware.ts
import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

// Routes prot?g?es et r?les autoris?s
const ADMIN_ACCESS = ["SUPER_ADMIN", "ADMIN", "DIRECTEUR_GENERAL", "DIRECTEUR", "COMPTABLE"];
const routeRoles: Record<string, string[]> = {
  // Routes sp?cifiques
  "/dashboard/admin_cantine": ["ADMIN_CANTINE", ...ADMIN_ACCESS],
  "/admin_cantine": ["ADMIN_CANTINE", ...ADMIN_ACCESS],

  "/dashboard/admin_transport": ["ADMIN_TRANSPORT", ...ADMIN_ACCESS],
  "/admin_transport": ["ADMIN_TRANSPORT", ...ADMIN_ACCESS],

  "/dashboard/admin_bibliotheque": ["ADMIN_BIBLIOTHEQUE", ...ADMIN_ACCESS],
  "/admin_bibliotheque": ["ADMIN_BIBLIOTHEQUE", ...ADMIN_ACCESS],

  "/dashboard/admin_librairie": ["ADMIN_LIBRAIRIE", ...ADMIN_ACCESS],
  "/admin_librairie": ["ADMIN_LIBRAIRIE", ...ADMIN_ACCESS],

  "/dashboard/parent": ["PARENT", ...ADMIN_ACCESS],
  "/parent": ["PARENT", ...ADMIN_ACCESS],

  "/dashboard/eleve": ["ELEVE", "PARENT", ...ADMIN_ACCESS],
  "/eleve": ["ELEVE", "PARENT", ...ADMIN_ACCESS],

  "/dashboard/enseignant": ["ENSEIGNANT", ...ADMIN_ACCESS],
  "/enseignant": ["ENSEIGNANT", ...ADMIN_ACCESS],

  "/dashboard/directeur_etudes": ["DIRECTEUR_ETUDES", ...ADMIN_ACCESS],
  "/directeur_etudes": ["DIRECTEUR_ETUDES", ...ADMIN_ACCESS],

  "/dashboard/directeur": ["DIRECTEUR_GENERAL", "DIRECTEUR", ...ADMIN_ACCESS],
  "/directeur": ["DIRECTEUR_GENERAL", "DIRECTEUR", ...ADMIN_ACCESS],

  // Routes g?n?riques (toujours en dernier)
  "/dashboard/admin": ["SUPER_ADMIN", "COMPTABLE", "ADMIN", "DIRECTEUR_GENERAL", "DIRECTEUR"],
  "/admin": ["SUPER_ADMIN", "COMPTABLE", "ADMIN", "DIRECTEUR_GENERAL", "DIRECTEUR"],
};

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const path = req.nextUrl.pathname;

    console.log("=== MIDDLEWARE ===");
    console.log("Path :", path);
    console.log("Role :", token?.role);

    for (const [route, allowedRoles] of Object.entries(routeRoles)) {
      if (path.startsWith(route)) {
        // Le token est normalement présent grâce à authorized()
        if (!token) {
          return NextResponse.redirect(new URL("/login", req.url));
        }

        if (!allowedRoles.includes(token.role as string)) {
          return NextResponse.redirect(new URL("/unauthorized", req.url));
        }

        return NextResponse.next();
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => {
        // Seules les routes du matcher arrivent ici.
        // Si pas de token, NextAuth redirige automatiquement vers /login.
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/admin_cantine/:path*",
    "/admin_transport/:path*",
    "/admin_bibliotheque/:path*",
    "/admin_librairie/:path*",
    "/parent/:path*",
    "/eleve/:path*",
    "/enseignant/:path*",
    "/directeur_etudes/:path*",
  ],
};