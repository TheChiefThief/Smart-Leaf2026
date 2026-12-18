import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/server/security/token";

const PROTECTED_PREFIXES = [
  "/guia",
  "/hoy",
  "/huerta",
  "/escanear",
  "/plantie",
  "/amigos",
  "/perfil",
];

const AUTH_ROUTES = ["/login", "/register"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  const isAuthPage = AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (isAuthPage && session) {
    return NextResponse.redirect(new URL("/guia", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/guia/:path*",
    "/hoy/:path*",
    "/huerta/:path*",
    "/escanear/:path*",
    "/plantie/:path*",
    "/amigos/:path*",
    "/perfil/:path*",
    "/login",
    "/register",
  ],
};
