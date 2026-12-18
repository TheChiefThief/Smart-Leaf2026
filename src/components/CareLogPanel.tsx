"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Droplets } from "lucide-react";
import {
  TIPOS_EVENTO,
  TIPO_EVENTO_LABELS,
  type TipoEvento,
} from "@/lib/schemas/plants";

export interface CareEventDto {
  id: string;
  tipo: string;
  fecha: string;
  notas: string | null;
}

interface CareLogPanelProps {
  plantId: string;
  initialEvents: CareEventDto[];
}

export function CareLogPanel({ plantId, initialEvents }: CareLogPanelProps) {
  const router = useRouter();
  const [events, setEvents] = useState<CareEventDto[]>(initialEvents);
  const [tipo, setTipo] = useState<TipoEvento>("RIEGO");
  const [notas, setNotas] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/plants/${plantId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo,
          notas: notas.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        event?: CareEventDto;
        message?: string;
      };
      if (!res.ok || !json.event) {
        setError(json.message ?? "No se pudo registrar el cuidado.");
        return;
      }
      setEvents((prev) => [json.event!, ...prev]);
      setNotas("");
      router.refresh();
    } catch {
      setError("Error de conexión al guardar evento.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-2xl border border-green-100 bg-white p-4 shadow-sm"
      >
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
          <CalendarPlus className="h-4 w-4 text-[#2E7D32]" />
          Registrar nuevo cuidado
        </h2>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700">
              Tipo de cuidado
            </label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoEvento)}
              className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
            >
              {TIPOS_EVENTO.map((t) => (
                <option key={t} value={t}>
                  {TIPO_EVENTO_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700">
              Notas (opcional)
            </label>
            <input
              type="text"
              maxLength={300}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej. Poda de puntas secas, agregué compost..."
              className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
            />
          </div>
        </div>

        {error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#2E7D32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-60"
          >
            {saving ? "Registrando..." : "Registrar cuidado"}
          </button>
        </div>
      </form>

      <section className="space-y-2.5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-600">
          Historial de cuidados ({events.length})
        </h2>

        {events.length === 0 ? (
          <p className="rounded-2xl border border-gray-200 bg-white p-4 text-xs text-gray-600">
            Todavía no hay eventos registrados para esta planta.
          </p>
        ) : (
          <ul className="space-y-2">
            {events.map((ev) => (
              <li
                key={ev.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-green-100 bg-white px-4 py-3"
              >
                <div className="flex items-start gap-2.5">
                  <Droplets className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7D32]" />
                  <div>
                    <p className="text-xs font-bold text-gray-900">
                      {TIPO_EVENTO_LABELS[ev.tipo as TipoEvento] ?? ev.tipo}
                    </p>
                    {ev.notas ? (
                      <p className="mt-0.5 text-xs text-gray-600">{ev.notas}</p>
                    ) : null}
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-gray-500">
                  {new Date(ev.fecha).toLocaleDateString("es-AR")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
