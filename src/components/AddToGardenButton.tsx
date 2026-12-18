"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";

interface AddToGardenButtonProps {
  especieId: string;
  nombreComun: string;
  frecuenciaRiegoSugerida: number;
  defaultUbicacion?: string;
  label?: string;
  compact?: boolean;
}

export function AddToGardenButton({
  especieId,
  nombreComun,
  frecuenciaRiegoSugerida,
  defaultUbicacion = "Balcón",
  label = "Sumar a mi huerta",
  compact = false,
}: AddToGardenButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [apodo, setApodo] = useState(nombreComun);
  const [ubicacion, setUbicacion] = useState(defaultUbicacion);
  const [frecuenciaRiegoDias, setFrecuenciaRiegoDias] = useState(
    Math.max(1, Math.min(60, frecuenciaRiegoSugerida || 3))
  );
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/plants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          especieId,
          apodo: apodo.trim(),
          ubicacion: ubicacion.trim(),
          frecuenciaRiegoDias: Number(frecuenciaRiegoDias),
          estadoSalud: "SALUDABLE",
        }),
      });
      const json = (await res.json()) as { message?: string };
      if (!res.ok) {
        setError(json.message ?? "No se pudo agregar la planta.");
        return;
      }
      setAdded(true);
      setOpen(false);
      router.refresh();
    } catch {
      setError("Error de conexión al guardar la planta.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className={
          compact
            ? "inline-flex items-center gap-1 rounded-xl bg-[#2E7D32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B5E20]"
            : "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2E7D32] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#1B5E20]"
        }
      >
        {added ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        <span>{added ? "Agregada" : label}</span>
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900">
                Sumar {nombreComun} a Mi Huerta
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar"
                className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Apodo para reconocerla
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={apodo}
                  onChange={(e) => setApodo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Ubicación
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    value={ubicacion}
                    onChange={(e) => setUbicacion(e.target.value)}
                    placeholder="Balcón, Patio, Living..."
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Riego (cada días)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={60}
                    value={frecuenciaRiegoDias}
                    onChange={(e) => setFrecuenciaRiegoDias(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                  />
                </div>
              </div>

              {error ? (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#2E7D32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-60"
                >
                  {saving ? "Guardando..." : "Confirmar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
