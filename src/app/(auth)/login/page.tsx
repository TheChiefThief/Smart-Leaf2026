"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Leaf, Loader2, LogIn } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "No pudimos iniciar sesión. Verificá tus datos.");
        return;
      }

      router.push("/guia");
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor. Intentá nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7FAF7] px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-green-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F5E9] text-[#2E7D32]">
            <Leaf className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Bienvenido a Smart-Leaf</h1>
          <p className="mt-1 text-sm text-gray-600">
            Tu guía inteligente de jardinería y huerto urbano
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#2E7D32] focus:bg-white focus:ring-2 focus:ring-[#2E7D32]/20"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-700">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#2E7D32] focus:bg-white focus:ring-2 focus:ring-[#2E7D32]/20"
            />
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E7D32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B5E20] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Ingresando...
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Iniciar sesión
              </>
            )}
          </button>
        </form>

        {process.env.NODE_ENV === "development" ? (
          <div className="mt-5 rounded-xl border border-green-200 bg-[#E8F5E9]/60 p-3 text-xs text-gray-700">
            <p className="font-semibold text-[#1B5E20]">Cuenta demo de desarrollo:</p>
            <p className="mt-0.5">
              Correo: <code className="font-mono font-semibold">demo@smartleaf.app</code> · Clave:{" "}
              <code className="font-mono font-semibold">SmartLeaf123!</code>
            </p>
          </div>
        ) : null}

        <p className="mt-6 text-center text-sm text-gray-600">
          ¿Todavía no tenés cuenta?{" "}
          <Link href="/register" className="font-semibold text-[#2E7D32] hover:underline">
            Registrate acá
          </Link>
        </p>
      </div>
    </main>
  );
}
