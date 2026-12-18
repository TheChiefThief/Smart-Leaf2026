"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  Camera,
  Check,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  analyzeLeafPixels,
  type LocalLeafAnalysis,
} from "@/lib/vision/localLeafAnalyzer";
import { ESTADO_SALUD_LABELS, type EstadoSalud } from "@/lib/schemas/plants";
import type { PlantiePlantOption } from "@/components/PlantieWorkspace";

interface SpeciesHit {
  id: string;
  nombreComun: string;
  nombreCientifico: string;
  esAutoctona: boolean;
}

interface LocalPlantScannerProps {
  userPlants: PlantiePlantOption[];
}

export function LocalPlantScanner({ userPlants }: LocalPlantScannerProps) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<LocalLeafAnalysis | null>(null);

  const [speciesQuery, setSpeciesQuery] = useState("");
  const [speciesHits, setSpeciesHits] = useState<SpeciesHit[]>([]);
  const [selectedSpecies, setSelectedSpecies] = useState<SpeciesHit | null>(null);

  const [selectedPlantId, setSelectedPlantId] = useState("");
  const [updatePlantHealth, setUpdatePlantHealth] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = speciesQuery.trim();
    if (q.length < 2) {
      setSpeciesHits([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/species?q=${encodeURIComponent(q)}&compatibles=false&pageSize=6`
        );
        if (!res.ok) return;
        const json = (await res.json()) as { items?: SpeciesHit[] };
        if (!cancelled) setSpeciesHits(json.items ?? []);
      } catch {
        // Ignorar errores de red durante tipeo
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [speciesQuery]);

  function runCanvasAnalysisFromImage(img: HTMLImageElement) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const targetW = 160;
    const targetH = Math.max(1, Math.round((img.height / Math.max(1, img.width)) * targetW));
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const imageData = ctx.getImageData(0, 0, targetW, targetH);
    const result = analyzeLeafPixels(imageData.data, targetW, targetH);
    setAnalysis(result);
    setSavedOk(false);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    const img = new Image();
    img.onload = () => {
      runCanvasAnalysisFromImage(img);
    };
    img.onerror = () => {
      setError("No pudimos leer esa imagen. Probá con JPG o PNG.");
    };
    img.src = objectUrl;
  }

  function runSyntheticDemoSample() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = 160;
    const h = 120;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fondo neutro + hoja verde con borde ligeramente amarillo para probar heurística HSV
    ctx.fillStyle = "#2b211b";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2e8b47";
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, 54, 34, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e2ca2f";
    ctx.beginPath();
    ctx.ellipse(w / 2 + 30, h / 2 - 8, 16, 10, 0.2, 0, Math.PI * 2);
    ctx.fill();

    const imageData = ctx.getImageData(0, 0, w, h);
    const result = analyzeLeafPixels(imageData.data, w, h);
    setPreviewUrl(canvas.toDataURL("image/png"));
    setAnalysis(result);
    setSavedOk(false);
    setError(null);
  }

  async function handleSaveAnalysis() {
    if (!analysis) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/scanner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantaUsuarioId: selectedPlantId || null,
          especieDetectada: selectedSpecies?.nombreComun ?? null,
          confianza: analysis.confianza,
          estadoSalud: analysis.estadoSalud,
          sintomaSugerido: analysis.sintomaSugerido,
          resumenMetricas: `${analysis.diagnosticoTexto} (${analysis.recomendacionInmediata})`,
          actualizarSaludPlanta: Boolean(selectedPlantId && updatePlantHealth),
        }),
      });
      const json = (await res.json()) as { message?: string };
      if (!res.ok) {
        setError(json.message ?? "No se pudo guardar el análisis.");
        return;
      }
      setSavedOk(true);
      router.refresh();
    } catch {
      setError("Error de conexión al guardar en tu historial.");
    } finally {
      setSaving(false);
    }
  }

  const badgeColor =
    analysis?.estadoSalud === "SALUDABLE"
      ? "bg-[#E8F5E9] text-[#1B5E20]"
      : analysis?.estadoSalud === "ATENCION"
        ? "bg-amber-100 text-amber-800"
        : "bg-red-100 text-red-800";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Escáner Visual Local</h1>
        <p className="text-sm text-gray-600">
          Analizá el estado foliar de tus plantas directamente en tu dispositivo sin enviar fotos a la nube.
        </p>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <section className="space-y-3 rounded-2xl border border-green-100 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-2 rounded-xl bg-[#F7FAF7] p-3 text-xs text-gray-700">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7D32]" />
          <span>
            <strong>Privacidad y costo cero:</strong> el análisis cromático HSV se ejecuta 100% en el navegador. Ninguna foto se sube a APIs pagas.
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2E7D32] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1B5E20]"
          >
            <Camera className="h-4 w-4" />
            Sacar foto o subir imagen
          </button>

          <button
            type="button"
            onClick={runSyntheticDemoSample}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-green-200 bg-[#F7FAF7] px-3.5 py-2.5 text-xs font-semibold text-[#1B5E20] hover:bg-[#E8F5E9]"
          >
            <Upload className="h-4 w-4" />
            Probar con muestra demo
          </button>
        </div>

        {previewUrl ? (
          <div className="overflow-hidden rounded-xl border border-green-100 bg-gray-900/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Vista previa de hoja analizada"
              className="mx-auto max-h-56 object-contain"
            />
          </div>
        ) : null}
      </section>

      {analysis ? (
        <section className="space-y-4 rounded-2xl border border-green-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-base font-bold text-gray-900">
              <Sparkles className="h-4 w-4 text-[#2E7D32]" />
              Lectura cromática foliar
            </h2>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badgeColor}`}>
              {ESTADO_SALUD_LABELS[analysis.estadoSalud as EstadoSalud] ??
                analysis.estadoSalud}{" "}
              · Confianza {Math.round(analysis.confianza * 100)}%
            </span>
          </div>

          <p className="text-xs leading-relaxed text-gray-700">
            {analysis.diagnosticoTexto}
          </p>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F7FAF7] p-3 text-xs sm:grid-cols-4">
            <div>
              <p className="text-gray-500">Verde sano</p>
              <p className="font-bold text-[#1B5E20]">{analysis.metrics.greenPct}%</p>
            </div>
            <div>
              <p className="text-gray-500">Clorosis amarilla</p>
              <p className="font-bold text-amber-700">{analysis.metrics.yellowPct}%</p>
            </div>
            <div>
              <p className="text-gray-500">Seco / marrón</p>
              <p className="font-bold text-orange-800">{analysis.metrics.brownPct}%</p>
            </div>
            <div>
              <p className="text-gray-500">Manchas claras</p>
              <p className="font-bold text-gray-700">{analysis.metrics.whiteSpotPct}%</p>
            </div>
          </div>

          <div className="rounded-xl border border-green-100 bg-[#E8F5E9]/50 p-3 text-xs text-gray-800">
            <strong>Recomendación inmediata:</strong> {analysis.recomendacionInmediata}
          </div>

          <div className="space-y-2 border-t border-gray-100 pt-3">
            <label className="block text-xs font-semibold text-gray-700">
              Asociar especie del catálogo (opcional)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={speciesQuery}
                onChange={(e) => setSpeciesQuery(e.target.value)}
                placeholder="Buscar entre 1.993 especies..."
                className="w-full rounded-xl border border-gray-200 py-2 pl-9 pr-3 text-xs focus:border-[#2E7D32] focus:outline-none"
              />
            </div>

            {selectedSpecies ? (
              <div className="flex items-center justify-between rounded-xl bg-[#E8F5E9] px-3 py-1.5 text-xs text-[#1B5E20]">
                <span>
                  Especie: <strong>{selectedSpecies.nombreComun}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSpecies(null)}
                  className="font-semibold underline"
                >
                  Quitar
                </button>
              </div>
            ) : speciesHits.length > 0 ? (
              <ul className="max-h-36 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200">
                {speciesHits.map((sp) => (
                  <li key={sp.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSpecies(sp);
                        setSpeciesHits([]);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-[#F7FAF7]"
                    >
                      <span>
                        <strong>{sp.nombreComun}</strong>{" "}
                        <span className="italic text-gray-500">
                          ({sp.nombreCientifico})
                        </span>
                      </span>
                      <span className="text-[#2E7D32]">Elegir</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {userPlants.length > 0 ? (
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-semibold text-gray-700">
                  Vincular a una planta de Mi Huerta (opcional)
                </label>
                <select
                  value={selectedPlantId}
                  onChange={(e) => setSelectedPlantId(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs focus:border-[#2E7D32] focus:outline-none"
                >
                  <option value="">Solo guardar en historial general</option>
                  {userPlants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.apodo} ({p.ubicacion})
                    </option>
                  ))}
                </select>

                {selectedPlantId ? (
                  <label className="flex items-center gap-2 text-xs text-gray-700">
                    <input
                      type="checkbox"
                      checked={updatePlantHealth}
                      onChange={(e) => setUpdatePlantHealth(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#2E7D32]"
                    />
                    Actualizar estado de salud de esta planta
                  </label>
                ) : null}
              </div>
            ) : null}

            {error ? (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Link
                href="/plantie"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20] hover:underline"
              >
                <Bot className="h-4 w-4" />
                Consultar detalles en Plantie
              </Link>

              <button
                type="button"
                disabled={saving || savedOk}
                onClick={handleSaveAnalysis}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E7D32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                {savedOk
                  ? "Análisis guardado"
                  : saving
                    ? "Guardando..."
                    : "Guardar en mi historial"}
              </button>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
