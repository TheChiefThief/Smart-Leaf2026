"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Leaf, Loader2 } from "lucide-react";
import {
  NIVELES_SOL,
  REGIONES_CLIMATICAS,
  REGION_LABELS,
  SOL_LABELS,
  TIPOS_VIVIENDA,
  VIVIENDA_LABELS,
  type NivelSol,
  type RegionClimatica,
  type TipoVivienda,
} from "@/server/domain/envTypes";

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  // Paso 1: Cuenta
  const [nombre, setNombre] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Paso 2: Entorno
  const [regionClimatica, setRegionClimatica] = useState<RegionClimatica>("NOA");
  const [ciudad, setCiudad] = useState("San Miguel de Tucumán");
  const [tipoVivienda, setTipoVivienda] = useState<TipoVivienda>("DEPARTAMENTO_BALCON");
  const [nivelSol, setNivelSol] = useState<NivelSol>("MEDIO");
  const [priorizarAutoctonas, setPriorizarAutoctonas] = useState(true);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleNextStep(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (nombre.trim().length < 2) {
      setError("Ingresá tu nombre (mínimo 2 caracteres).");
      return;
    }
    if (!/^[a-z0-9_]{3,24}$/.test(username.trim().toLowerCase())) {
      setError("El usuario debe tener entre 3 y 24 caracteres (solo minúsculas, números o _).");
      return;
    }
    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    setStep(2);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          username: username.trim().toLowerCase(),
          email,
          password,
          regionClimatica,
          ciudad,
          tipoVivienda,
          nivelSol,
          priorizarAutoctonas,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        const firstFieldError = data.errors
          ? (Object.values(data.errors).flat()[0] as string | undefined)
          : undefined;
        setError(firstFieldError || data.message || "No pudimos crear tu cuenta.");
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
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E8F5E9] text-[#2E7D32]">
            <Leaf className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Creá tu cuenta en Smart-Leaf</h1>
          <p className="mt-1 text-xs font-medium text-[#2E7D32]">
            Paso {step} de 2 · {step === 1 ? "Tus datos de acceso" : "Configurá tu espacio"}
          </p>
          <div className="mt-3 flex w-full gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-[#2E7D32]" />
            <div
              className={`h-1.5 flex-1 rounded-full transition ${
                step === 2 ? "bg-[#2E7D32]" : "bg-gray-200"
              }`}
            />
          </div>
        </div>

        {step === 1 ? (
          <form onSubmit={handleNextStep} className="space-y-3.5">
            <div>
              <label htmlFor="nombre" className="mb-1 block text-sm font-medium text-gray-700">
                Nombre completo
              </label>
              <input
                id="nombre"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Julián Ruiz"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E7D32] focus:bg-white focus:ring-2 focus:ring-[#2E7D32]/20"
              />
            </div>

            <div>
              <label htmlFor="username" className="mb-1 block text-sm font-medium text-gray-700">
                Nombre de usuario (para amigos)
              </label>
              <input
                id="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="ej. julian_tuc"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E7D32] focus:bg-white focus:ring-2 focus:ring-[#2E7D32]/20"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="mb-1 block text-sm font-medium text-gray-700">
                Correo electrónico
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E7D32] focus:bg-white focus:ring-2 focus:ring-[#2E7D32]/20"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="mb-1 block text-sm font-medium text-gray-700">
                Contraseña (mínimo 8 caracteres)
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E7D32] focus:bg-white focus:ring-2 focus:ring-[#2E7D32]/20"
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E7D32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B5E20]"
            >
              Continuar a mi espacio
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="region" className="mb-1 block text-sm font-medium text-gray-700">
                Zona climática
              </label>
              <select
                id="region"
                value={regionClimatica}
                onChange={(e) => setRegionClimatica(e.target.value as RegionClimatica)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-[#2E7D32] focus:bg-white"
              >
                {REGIONES_CLIMATICAS.map((reg) => (
                  <option key={reg} value={reg}>
                    {REGION_LABELS[reg]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ciudad" className="mb-1 block text-sm font-medium text-gray-700">
                Ciudad o localidad
              </label>
              <input
                id="ciudad"
                type="text"
                required
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E7D32] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="vivienda" className="mb-1 block text-sm font-medium text-gray-700">
                ¿Dónde vas a plantar?
              </label>
              <select
                id="vivienda"
                value={tipoVivienda}
                onChange={(e) => setTipoVivienda(e.target.value as TipoVivienda)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-[#2E7D32] focus:bg-white"
              >
                {TIPOS_VIVIENDA.map((viv) => (
                  <option key={viv} value={viv}>
                    {VIVIENDA_LABELS[viv]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sol" className="mb-1 block text-sm font-medium text-gray-700">
                Exposición solar disponible
              </label>
              <select
                id="sol"
                value={nivelSol}
                onChange={(e) => setNivelSol(e.target.value as NivelSol)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-[#2E7D32] focus:bg-white"
              >
                {NIVELES_SOL.map((sol) => (
                  <option key={sol} value={sol}>
                    {SOL_LABELS[sol]}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-green-100 bg-[#E8F5E9]/50 p-3">
              <input
                type="checkbox"
                checked={priorizarAutoctonas}
                onChange={(e) => setPriorizarAutoctonas(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-[#2E7D32]"
              />
              <span className="text-xs text-gray-700">
                <strong className="block text-[#1B5E20]">
                  Priorizar plantas autóctonas de mi zona
                </strong>
                Requieren menos agua y se adaptan mejor al clima regional.
              </span>
            </label>

            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {error}
              </div>
            ) : null}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#2E7D32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B5E20] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creando cuenta...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    Crear mi huerta
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-gray-600">
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="font-semibold text-[#2E7D32] hover:underline">
            Iniciá sesión
          </Link>
        </p>
      </div>
    </main>
  );
}
