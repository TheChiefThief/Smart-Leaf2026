"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, LogOut, Save } from "lucide-react";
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
import type { PublicUser } from "@/server/services/AuthService";

interface ProfileFormProps {
  initialProfile: PublicUser;
}

export function ProfileForm({ initialProfile }: ProfileFormProps) {
  const router = useRouter();
  const [nombre, setNombre] = useState(initialProfile.nombre);
  const [regionClimatica, setRegionClimatica] = useState<RegionClimatica>(
    (REGIONES_CLIMATICAS.includes(initialProfile.regionClimatica as RegionClimatica)
      ? initialProfile.regionClimatica
      : "NOA") as RegionClimatica
  );
  const [ciudad, setCiudad] = useState(initialProfile.ciudad);
  const [tipoVivienda, setTipoVivienda] = useState<TipoVivienda>(
    (TIPOS_VIVIENDA.includes(initialProfile.tipoVivienda as TipoVivienda)
      ? initialProfile.tipoVivienda
      : "DEPARTAMENTO_BALCON") as TipoVivienda
  );
  const [nivelSol, setNivelSol] = useState<NivelSol>(
    (NIVELES_SOL.includes(initialProfile.nivelSol as NivelSol)
      ? initialProfile.nivelSol
      : "MEDIO") as NivelSol
  );
  const [priorizarAutoctonas, setPriorizarAutoctonas] = useState(
    initialProfile.priorizarAutoctonas
  );
  const [huertaVisibleAmigos, setHuertaVisibleAmigos] = useState(
    initialProfile.huertaVisibleAmigos
  );

  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "error"; text: string } | null>(
    null
  );

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);

    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          regionClimatica,
          ciudad,
          tipoVivienda,
          nivelSol,
          priorizarAutoctonas,
          huertaVisibleAmigos,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setStatus({
          type: "error",
          text: data.message || "No pudimos guardar los cambios.",
        });
        return;
      }

      setStatus({
        type: "ok",
        text: "Perfil de entorno actualizado. Tu guía ya refleja estos datos.",
      });
      router.refresh();
    } catch {
      setStatus({
        type: "error",
        text: "Error de red al guardar el perfil.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-green-100 bg-white p-5 shadow-sm"
      >
        <div>
          <h2 className="text-base font-semibold text-gray-900">Mi espacio y preferencias</h2>
          <p className="text-xs text-gray-500">
            @{initialProfile.username} · {initialProfile.email}
          </p>
        </div>

        <div>
          <label htmlFor="prof-nombre" className="mb-1 block text-sm font-medium text-gray-700">
            Nombre
          </label>
          <input
            id="prof-nombre"
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E7D32] focus:bg-white"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-region" className="mb-1 block text-sm font-medium text-gray-700">
              Zona climática
            </label>
            <select
              id="prof-region"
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
            <label htmlFor="prof-ciudad" className="mb-1 block text-sm font-medium text-gray-700">
              Ciudad
            </label>
            <input
              id="prof-ciudad"
              type="text"
              required
              value={ciudad}
              onChange={(e) => setCiudad(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#2E7D32] focus:bg-white"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-vivienda" className="mb-1 block text-sm font-medium text-gray-700">
              Tipo de vivienda
            </label>
            <select
              id="prof-vivienda"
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
            <label htmlFor="prof-sol" className="mb-1 block text-sm font-medium text-gray-700">
              Exposición solar
            </label>
            <select
              id="prof-sol"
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
        </div>

        <div className="space-y-2.5 pt-1">
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-green-100 bg-[#F7FAF7] p-3">
            <input
              type="checkbox"
              checked={priorizarAutoctonas}
              onChange={(e) => setPriorizarAutoctonas(e.target.checked)}
              className="h-4 w-4 accent-[#2E7D32]"
            />
            <span className="text-sm text-gray-700">
              Priorizar <strong>plantas autóctonas</strong> de mi región en la Guía
            </span>
          </label>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
            <input
              type="checkbox"
              checked={huertaVisibleAmigos}
              onChange={(e) => setHuertaVisibleAmigos(e.target.checked)}
              className="h-4 w-4 accent-[#2E7D32]"
            />
            <span className="text-sm text-gray-700">
              Permitir que mis <strong>amigos aceptados</strong> visiten mi huerta en modo lectura
            </span>
          </label>
        </div>

        {status ? (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm ${
              status.type === "ok"
                ? "border-green-200 bg-[#E8F5E9] text-[#1B5E20]"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {status.type === "ok" ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
            <span>{status.text}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={saving}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E7D32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B5E20] disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Guardar configuración
        </button>
      </form>

      <div className="rounded-2xl border border-gray-200 bg-white p-4">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          {loggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
        </button>
      </div>
    </div>
  );
}
