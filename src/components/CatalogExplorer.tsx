"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Especie } from "@prisma/client";
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Filter,
  Leaf,
  Search,
  Sparkles,
  Sun,
} from "lucide-react";
import { AddToGardenButton } from "@/components/AddToGardenButton";
import { SpeciesImage } from "@/components/SpeciesImage";
import { SOL_LABELS, type NivelSol } from "@/server/domain/envTypes";

interface CatalogSearchResponse {
  items: Especie[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categories: string[];
}

interface CatalogExplorerProps {
  initialData: CatalogSearchResponse;
  totalCatalogCount: number;
  defaultUbicacion: string;
}

export function CatalogExplorer({
  initialData,
  totalCatalogCount,
  defaultUbicacion,
}: CatalogExplorerProps) {
  const [data, setData] = useState<CatalogSearchResponse>(initialData);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [categoria, setCategoria] = useState("TODAS");
  const [soloCompatibles, setSoloCompatibles] = useState(true);
  const [soloAutoctonas, setSoloAutoctonas] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 280);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!hasInteracted) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const sp = new URLSearchParams();
        if (debouncedQuery.trim()) sp.set("q", debouncedQuery.trim());
        if (categoria !== "TODAS") sp.set("categoria", categoria);
        sp.set("compatibles", String(soloCompatibles));
        if (soloAutoctonas) sp.set("autoctonas", "true");
        sp.set("page", String(page));
        sp.set("pageSize", "24");

        const res = await fetch(`/api/species?${sp.toString()}`);
        if (!res.ok) return;
        const json = (await res.json()) as CatalogSearchResponse;
        if (!cancelled) {
          setData(json);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, categoria, soloCompatibles, soloAutoctonas, page, hasInteracted]);

  function updateFilter(fn: () => void) {
    setHasInteracted(true);
    setPage(1);
    fn();
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl border border-green-100 bg-white p-3.5 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setHasInteracted(true);
              setPage(1);
              setQuery(e.target.value);
            }}
            placeholder={`Buscar entre ${totalCatalogCount.toLocaleString("es-AR")} especies (ej. Burrito, Tomate, Aloysia...)`}
            className="w-full rounded-xl border border-gray-200 bg-[#F7FAF7] py-2.5 pl-9 pr-3 text-sm text-gray-900 focus:border-[#2E7D32] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateFilter(() => setSoloCompatibles(true))}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              soloCompatibles
                ? "bg-[#2E7D32] text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Compatibles con mi espacio
          </button>
          <button
            type="button"
            onClick={() => updateFilter(() => setSoloCompatibles(false))}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              !soloCompatibles
                ? "bg-[#2E7D32] text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Todas ({totalCatalogCount.toLocaleString("es-AR")})
          </button>

          <button
            type="button"
            onClick={() => updateFilter(() => setSoloAutoctonas((prev) => !prev))}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              soloAutoctonas
                ? "border-[#2E7D32] bg-[#E8F5E9] text-[#1B5E20]"
                : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Solo autóctonas
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 shrink-0 text-gray-500" />
          <select
            aria-label="Filtrar por categoría"
            value={categoria}
            onChange={(e) => updateFilter(() => setCategoria(e.target.value))}
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 focus:border-[#2E7D32] focus:outline-none"
          >
            <option value="TODAS">Todas las categorías</option>
            {data.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-semibold text-gray-600">
          {loading
            ? "Buscando especies..."
            : `${data.total.toLocaleString("es-AR")} especies encontradas`}
        </p>
        <p className="text-xs text-gray-500">
          Página {data.page} de {data.totalPages}
        </p>
      </div>

      {data.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-green-300 bg-white p-8 text-center">
          <Leaf className="mx-auto h-9 w-9 text-[#2E7D32]" />
          <p className="mt-2 text-sm font-semibold text-gray-900">
            No encontramos especies con esos filtros
          </p>
          <p className="mt-1 text-xs text-gray-600">
            Probá quitando la categoría o explorando el catálogo completo de{" "}
            {totalCatalogCount.toLocaleString("es-AR")} especies.
          </p>
          {soloCompatibles ? (
            <button
              type="button"
              onClick={() => updateFilter(() => setSoloCompatibles(false))}
              className="mt-3 rounded-xl bg-[#2E7D32] px-4 py-2 text-xs font-semibold text-white"
            >
              Ver todas las especies
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-3">
          {data.items.map((sp) => (
            <article
              key={sp.id}
              className="rounded-2xl border border-green-100 bg-white p-3.5 shadow-sm"
            >
              <div className="flex gap-3">
                <Link href={`/guia/${sp.id}`} className="shrink-0">
                  <SpeciesImage
                    src={sp.imagenUrl}
                    alt={sp.nombreComun}
                    className="h-20 w-20 rounded-xl object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/guia/${sp.id}`}
                        className="block truncate text-base font-bold text-gray-900 hover:text-[#2E7D32]"
                      >
                        {sp.nombreComun}
                      </Link>
                      <p className="truncate text-xs italic text-gray-500">
                        {sp.nombreCientifico}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-700">
                      {sp.categoria}
                    </span>
                  </div>

                  {sp.esAutoctona ? (
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-2 py-0.5 text-[11px] font-semibold text-[#1B5E20]">
                      <Leaf className="h-3 w-3" />
                      Autóctona
                    </span>
                  ) : null}

                  <p className="mt-1.5 line-clamp-2 text-xs text-gray-700">
                    {sp.descripcion}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5">
                <div className="flex flex-wrap gap-3 text-xs text-gray-600">
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="h-3.5 w-3.5 text-sky-600" />
                    Cada {sp.frecuenciaRiegoDias} días
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Sun className="h-3.5 w-3.5 text-amber-500" />
                    {SOL_LABELS[sp.solRequerido as NivelSol] ?? sp.solRequerido}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/guia/${sp.id}`}
                    className="rounded-xl border border-green-200 px-2.5 py-1.5 text-xs font-semibold text-[#1B5E20] hover:bg-[#F7FAF7]"
                  >
                    Ver ficha
                  </Link>
                  <AddToGardenButton
                    especieId={sp.id}
                    nombreComun={sp.nombreComun}
                    frecuenciaRiegoSugerida={sp.frecuenciaRiegoDias}
                    defaultUbicacion={defaultUbicacion}
                    label="Sumar"
                    compact
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {data.totalPages > 1 ? (
        <div className="flex items-center justify-between rounded-2xl border border-green-100 bg-white px-4 py-3">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => {
              setHasInteracted(true);
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </button>

          <span className="text-xs font-semibold text-gray-700">
            Página {data.page} / {data.totalPages}
          </span>

          <button
            type="button"
            disabled={page >= data.totalPages || loading}
            onClick={() => {
              setHasInteracted(true);
              setPage((p) => Math.min(data.totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            Siguiente
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
