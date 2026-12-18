"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Droplets } from "lucide-react";

export interface TodayTaskPlant {
  id: string;
  apodo: string;
  ubicacion: string;
  frecuenciaRiegoDias: number;
  proximoRiego: string;
  nombreComun: string | null;
}

interface TodayChecklistProps {
  initialTasks: TodayTaskPlant[];
}

export function TodayChecklist({ initialTasks }: TodayChecklistProps) {
  const router = useRouter();
  const [tasks, setTasks] = useState<TodayTaskPlant[]>(initialTasks);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [doneCount, setDoneCount] = useState(0);

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  async function markWatered(plantId: string) {
    setLoadingId(plantId);
    try {
      const res = await fetch(`/api/plants/${plantId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo: "RIEGO", notas: "Regada desde Agenda Hoy" }),
      });
      if (!res.ok) return;
      setTasks((prev) => prev.filter((t) => t.id !== plantId));
      setDoneCount((c) => c + 1);
      router.refresh();
    } finally {
      setLoadingId(null);
    }
  }

  if (tasks.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-green-100 bg-white p-4 text-sm text-gray-700">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2E7D32]" />
        <span>
          {doneCount > 0
            ? `¡Excelente! Completaste ${doneCount} ${doneCount === 1 ? "riego" : "riegos"} hoy.`
            : "¡Todo al día! Hoy no tenés riegos pendientes."}
        </span>
      </div>
    );
  }

  return (
    <div className="grid gap-2.5">
      {tasks.map((p) => {
        const isOverdue =
          new Date(p.proximoRiego).getTime() <
          new Date().setHours(0, 0, 0, 0);

        return (
          <div
            key={p.id}
            className="flex items-center justify-between gap-3 rounded-2xl border border-green-200 bg-white p-4 shadow-sm"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Link
                  href={`/huerta/${p.id}`}
                  className="truncate font-semibold text-gray-900 hover:text-[#2E7D32]"
                >
                  {p.apodo}
                </Link>
                {isOverdue ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    Atrasada
                  </span>
                ) : null}
              </div>
              <p className="truncate text-xs text-gray-500">
                {p.nombreComun ?? "Planta"} · {p.ubicacion} · cada{" "}
                {p.frecuenciaRiegoDias} d
              </p>
            </div>

            <button
              type="button"
              disabled={loadingId === p.id}
              onClick={() => markWatered(p.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2E7D32] px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1B5E20] disabled:opacity-60"
            >
              {loadingId === p.id ? (
                <Droplets className="h-3.5 w-3.5 animate-pulse" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>{loadingId === p.id ? "Guardando..." : "Regada"}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
