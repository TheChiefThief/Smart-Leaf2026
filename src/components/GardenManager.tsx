"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock,
  Droplets,
  Leaf,
  MapPin,
  Pencil,
  Plus,
  Search,
  Sprout,
  Trash2,
  X,
} from "lucide-react";
import { SpeciesImage } from "@/components/SpeciesImage";
import {
  ESTADOS_SALUD,
  ESTADO_SALUD_LABELS,
  type EstadoSalud,
} from "@/lib/schemas/plants";

export interface PlantSpeciesSummary {
  id: string;
  nombreComun: string;
  nombreCientifico: string;
  esAutoctona: boolean;
  imagenUrl: string;
}

export interface PlantDto {
  id: string;
  apodo: string;
  ubicacion: string;
  frecuenciaRiegoDias: number;
  ultimoRiego: string;
  proximoRiego: string;
  estadoSalud: string;
  imagenUrl: string | null;
  especie: PlantSpeciesSummary | null;
}

interface SpeciesOption {
  id: string;
  nombreComun: string;
  nombreCientifico: string;
  frecuenciaRiegoDias: number;
  esAutoctona: boolean;
}

interface GardenManagerProps {
  initialPlants: PlantDto[];
  defaultUbicacion: string;
}

export function GardenManager({
  initialPlants,
  defaultUbicacion,
}: GardenManagerProps) {
  const router = useRouter();
  const [plants, setPlants] = useState<PlantDto[]>(initialPlants);
  const [wateringId, setWateringId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Modal nueva planta
  const [createOpen, setCreateOpen] = useState(false);
  const [speciesQuery, setSpeciesQuery] = useState("");
  const [speciesResults, setSpeciesResults] = useState<SpeciesOption[]>([]);
  const [selectedSpecies, setSelectedSpecies] = useState<SpeciesOption | null>(null);
  const [newApodo, setNewApodo] = useState("");
  const [newUbicacion, setNewUbicacion] = useState(defaultUbicacion);
  const [newFrecuencia, setNewFrecuencia] = useState(3);
  const [newSalud, setNewSalud] = useState<EstadoSalud>("SALUDABLE");
  const [savingCreate, setSavingCreate] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Modal editar planta
  const [editingPlant, setEditingPlant] = useState<PlantDto | null>(null);
  const [editApodo, setEditApodo] = useState("");
  const [editUbicacion, setEditUbicacion] = useState("");
  const [editFrecuencia, setEditFrecuencia] = useState(3);
  const [editSalud, setEditSalud] = useState<EstadoSalud>("SALUDABLE");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    setPlants(initialPlants);
  }, [initialPlants]);

  useEffect(() => {
    if (!createOpen) return;
    const q = speciesQuery.trim();
    if (q.length < 2) {
      setSpeciesResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/species?q=${encodeURIComponent(q)}&compatibles=false&pageSize=8`
        );
        if (!res.ok) return;
        const json = (await res.json()) as { items?: SpeciesOption[] };
        if (!cancelled) {
          setSpeciesResults(json.items ?? []);
        }
      } catch {
        // Ignorar errores transitorios de tipeo
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [speciesQuery, createOpen]);

  function openCreateModal() {
    setSelectedSpecies(null);
    setSpeciesQuery("");
    setSpeciesResults([]);
    setNewApodo("");
    setNewUbicacion(defaultUbicacion);
    setNewFrecuencia(3);
    setNewSalud("SALUDABLE");
    setCreateError(null);
    setCreateOpen(true);
  }

  function openEditModal(plant: PlantDto) {
    setEditingPlant(plant);
    setEditApodo(plant.apodo);
    setEditUbicacion(plant.ubicacion);
    setEditFrecuencia(plant.frecuenciaRiegoDias);
    setEditSalud(
      ESTADOS_SALUD.includes(plant.estadoSalud as EstadoSalud)
        ? (plant.estadoSalud as EstadoSalud)
        : "SALUDABLE"
    );
    setEditError(null);
  }

  async function handleQuickWater(plantId: string) {
    setWateringId(plantId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/plants/${plantId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo: "RIEGO" }),
      });
      if (!res.ok) return;
      const json = (await res.json()) as { plant: PlantDto };
      setPlants((prev) =>
        prev.map((p) => (p.id === plantId ? json.plant : p))
      );
      setFeedback(`Riego registrado para "${json.plant.apodo}".`);
      router.refresh();
    } finally {
      setWateringId(null);
    }
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingCreate(true);
    setCreateError(null);
    try {
      const res = await fetch("/api/plants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          especieId: selectedSpecies?.id ?? null,
          apodo: newApodo.trim(),
          ubicacion: newUbicacion.trim(),
          frecuenciaRiegoDias: Number(newFrecuencia),
          estadoSalud: newSalud,
        }),
      });
      const json = (await res.json()) as { plant?: PlantDto; message?: string };
      if (!res.ok || !json.plant) {
        setCreateError(json.message ?? "No se pudo crear la planta.");
        return;
      }
      setPlants((prev) => [json.plant!, ...prev]);
      setCreateOpen(false);
      setFeedback(`"${json.plant.apodo}" sumada a Mi Huerta.`);
      router.refresh();
    } catch {
      setCreateError("Error de conexión al guardar.");
    } finally {
      setSavingCreate(false);
    }
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPlant) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/plants/${editingPlant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apodo: editApodo.trim(),
          ubicacion: editUbicacion.trim(),
          frecuenciaRiegoDias: Number(editFrecuencia),
          estadoSalud: editSalud,
        }),
      });
      const json = (await res.json()) as { plant?: PlantDto; message?: string };
      if (!res.ok || !json.plant) {
        setEditError(json.message ?? "No se pudo actualizar la planta.");
        return;
      }
      setPlants((prev) =>
        prev.map((p) => (p.id === editingPlant.id ? json.plant! : p))
      );
      setEditingPlant(null);
      setFeedback(`Cambios guardados en "${json.plant.apodo}".`);
      router.refresh();
    } catch {
      setEditError("Error de conexión al actualizar.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(plant: PlantDto) {
    if (!window.confirm(`¿Eliminar "${plant.apodo}" de Mi Huerta?`)) return;
    const res = await fetch(`/api/plants/${plant.id}`, { method: "DELETE" });
    if (!res.ok) return;
    setPlants((prev) => prev.filter((p) => p.id !== plant.id));
    setFeedback(`"${plant.apodo}" eliminada.`);
    router.refresh();
  }

  const now = Date.now();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Mi Huerta</h1>
          <p className="text-sm text-gray-600">
            {plants.length}{" "}
            {plants.length === 1 ? "planta registrada" : "plantas registradas"}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E7D32] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1B5E20]"
        >
          <Plus className="h-4 w-4" />
          Nueva planta
        </button>
      </div>

      {feedback ? (
        <div className="rounded-xl border border-green-200 bg-[#E8F5E9] px-3.5 py-2 text-xs font-medium text-[#1B5E20]">
          {feedback}
        </div>
      ) : null}

      {plants.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-green-300 bg-white p-8 text-center">
          <Sprout className="mx-auto h-10 w-10 text-[#2E7D32]" />
          <h2 className="mt-3 text-base font-semibold text-gray-900">
            Todavía no cargaste plantas
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Sumá una desde el botón &ldquo;Nueva planta&rdquo; o explorá la Guía.
          </p>
          <Link
            href="/guia"
            className="mt-4 inline-block rounded-xl bg-[#2E7D32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B5E20]"
          >
            Ir a la Guía
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {plants.map((planta) => {
            const diffDays = Math.ceil(
              (new Date(planta.proximoRiego).getTime() - now) /
                (1000 * 60 * 60 * 24)
            );
            const riegoTexto =
              diffDays < 0
                ? `Atrasada (${Math.abs(diffDays)} d)`
                : diffDays === 0
                  ? "Regar hoy"
                  : diffDays === 1
                    ? "Riego mañana"
                    : `En ${diffDays} días`;

            const badgeClass =
              planta.estadoSalud === "SALUDABLE"
                ? "bg-[#E8F5E9] text-[#1B5E20]"
                : planta.estadoSalud === "ATENCION"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-red-100 text-red-800";

            return (
              <article
                key={planta.id}
                className="rounded-2xl border border-green-100 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <Link href={`/huerta/${planta.id}`} className="shrink-0">
                    <SpeciesImage
                      src={planta.imagenUrl ?? planta.especie?.imagenUrl}
                      alt={planta.apodo}
                      className="h-16 w-16 rounded-xl object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/huerta/${planta.id}`}
                            className="truncate text-base font-bold text-gray-900 hover:text-[#2E7D32]"
                          >
                            {planta.apodo}
                          </Link>
                          {planta.especie?.esAutoctona ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-2 py-0.5 text-[10px] font-semibold text-[#1B5E20]">
                              <Leaf className="h-3 w-3" />
                              Autóctona
                            </span>
                          ) : null}
                        </div>
                        <p className="truncate text-xs text-gray-500">
                          {planta.especie?.nombreComun ?? "Planta personalizada"}
                          {planta.especie
                            ? ` (${planta.especie.nombreCientifico})`
                            : ""}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                      >
                        {ESTADO_SALUD_LABELS[planta.estadoSalud as EstadoSalud] ??
                          planta.estadoSalud}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-gray-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-gray-400" />
                        {planta.ubicacion}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          diffDays <= 0 ? "text-[#1B5E20]" : "text-gray-600"
                        }`}
                      >
                        <Droplets className="h-3.5 w-3.5 text-sky-600" />
                        {riegoTexto} · cada {planta.frecuenciaRiegoDias} d
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5">
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/huerta/${planta.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Historial
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditModal(planta)}
                      className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(planta)}
                      aria-label={`Eliminar ${planta.apodo}`}
                      className="inline-flex items-center rounded-xl border border-red-100 px-2 py-1.5 text-xs text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={wateringId === planta.id}
                    onClick={() => handleQuickWater(planta.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#2E7D32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {wateringId === planta.id ? "Regando..." : "Regar"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900">
                Agregar nueva planta
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Buscar especie en el catálogo (opcional)
                </label>
                <div className="relative mt-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={speciesQuery}
                    onChange={(e) => setSpeciesQuery(e.target.value)}
                    placeholder="Ej. Lavanda, Tomate, Potus..."
                    className="w-full rounded-xl border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-[#2E7D32] focus:outline-none"
                  />
                </div>
                {selectedSpecies ? (
                  <div className="mt-1.5 flex items-center justify-between rounded-xl bg-[#E8F5E9] px-3 py-1.5 text-xs text-[#1B5E20]">
                    <span>
                      Seleccionada: <strong>{selectedSpecies.nombreComun}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedSpecies(null)}
                      className="font-semibold underline"
                    >
                      Quitar
                    </button>
                  </div>
                ) : null}
                {speciesResults.length > 0 && !selectedSpecies ? (
                  <ul className="mt-1.5 max-h-40 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200 bg-white">
                    {speciesResults.map((sp) => (
                      <li key={sp.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSpecies(sp);
                            if (!newApodo) setNewApodo(sp.nombreComun);
                            setNewFrecuencia(sp.frecuenciaRiegoDias);
                            setSpeciesResults([]);
                          }}
                          className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-[#F7FAF7]"
                        >
                          <span>
                            <strong className="text-gray-900">{sp.nombreComun}</strong>{" "}
                            <span className="italic text-gray-500">
                              ({sp.nombreCientifico})
                            </span>
                          </span>
                          <span className="text-[11px] text-[#2E7D32]">Elegir</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Apodo de la planta *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={newApodo}
                  onChange={(e) => setNewApodo(e.target.value)}
                  placeholder="Ej. Romero de la ventana"
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Ubicación *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    value={newUbicacion}
                    onChange={(e) => setNewUbicacion(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Riego (días) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={60}
                    value={newFrecuencia}
                    onChange={(e) => setNewFrecuencia(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Estado inicial
                </label>
                <select
                  value={newSalud}
                  onChange={(e) => setNewSalud(e.target.value as EstadoSalud)}
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                >
                  {ESTADOS_SALUD.map((st) => (
                    <option key={st} value={st}>
                      {ESTADO_SALUD_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              {createError ? (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                  {createError}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingCreate}
                  className="rounded-xl bg-[#2E7D32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-60"
                >
                  {savingCreate ? "Guardando..." : "Guardar planta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {editingPlant ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900">
                Editar {editingPlant.apodo}
              </h2>
              <button
                type="button"
                onClick={() => setEditingPlant(null)}
                className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Apodo
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={editApodo}
                  onChange={(e) => setEditApodo(e.target.value)}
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
                    value={editUbicacion}
                    onChange={(e) => setEditUbicacion(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Riego (días)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={60}
                    value={editFrecuencia}
                    onChange={(e) => setEditFrecuencia(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  Estado de salud
                </label>
                <select
                  value={editSalud}
                  onChange={(e) => setEditSalud(e.target.value as EstadoSalud)}
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                >
                  {ESTADOS_SALUD.map((st) => (
                    <option key={st} value={st}>
                      {ESTADO_SALUD_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              {editError ? (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                  {editError}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPlant(null)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-[#2E7D32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-60"
                >
                  {savingEdit ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
