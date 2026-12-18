"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import {
  ESTADOS_SUSTRATO,
  SINTOMAS_CLAVE,
  SINTOMA_LABELS,
  SUSTRATO_LABELS,
  type EstadoSustrato,
  type SintomaClave,
} from "@/lib/schemas/diagnostics";

export interface PlantiePlantOption {
  id: string;
  apodo: string;
  ubicacion: string;
}

export interface AnalysisHistoryDto {
  id: string;
  origenMotor: string;
  especieDetectada: string | null;
  estadoSalud: string | null;
  mensajeUsuario: string | null;
  resultadoDiagnostico: string;
  createdAt: string;
  plantaApodo: string | null;
}

interface ChatBubble {
  id: string;
  role: "user" | "assistant";
  text: string;
  meta?: string;
  speciesLink?: { id: string; nombreComun: string } | null;
}

interface RuleDiagnosisCard {
  rule: {
    causaProbable: string;
    accionInmediata: string;
    prevencion: string;
  };
  suggestedHealth: string;
}

interface PlantieWorkspaceProps {
  aiMode: "local" | "ollama";
  ollamaModel: string;
  userPlants: PlantiePlantOption[];
  initialHistory: AnalysisHistoryDto[];
}

const QUICK_PROMPTS = [
  "¿Qué puedo plantar en mi espacio?",
  "Mi planta tiene hojas amarillas y tierra húmeda",
  "¿Cómo cuido el Burrito?",
  "¿Qué tengo que regar hoy?",
];

export function PlantieWorkspace({
  aiMode,
  ollamaModel,
  userPlants,
  initialHistory,
}: PlantieWorkspaceProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"chat" | "rules">("chat");
  const [history, setHistory] = useState<AnalysisHistoryDto[]>(initialHistory);

  // Chat state
  const [selectedPlantId, setSelectedPlantId] = useState<string>("");
  const [messageInput, setMessageInput] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatBubble[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "¡Hola! Soy Plantie. Podés preguntarme sobre síntomas, cuidados de cualquier especie del catálogo o qué plantar según tu clima y vivienda.",
      meta:
        aiMode === "ollama"
          ? `Ollama (${ollamaModel}) + Motor Local`
          : "Motor Local Experto (sin costo)",
    },
  ]);

  // Rule diagnosis state
  const [rulePlantId, setRulePlantId] = useState<string>("");
  const [sintomaClave, setSintomaClave] =
    useState<SintomaClave>("HOJAS_AMARILLAS");
  const [sustratoEstado, setSustratoEstado] =
    useState<EstadoSustrato>("HUMEDO");
  const [updateHealth, setUpdateHealth] = useState(false);
  const [runningRule, setRunningRule] = useState(false);
  const [ruleResult, setRuleResult] = useState<RuleDiagnosisCard | null>(null);
  const [ruleError, setRuleError] = useState<string | null>(null);

  async function sendChatMessage(textToSend: string) {
    const clean = textToSend.trim();
    if (clean.length < 2 || sendingChat) return;

    setSendingChat(true);
    setChatError(null);
    const userBubble: ChatBubble = {
      id: `u_${Date.now()}`,
      role: "user",
      text: clean,
    };
    setMessages((prev) => [...prev, userBubble]);
    setMessageInput("");

    try {
      const res = await fetch("/api/plantie/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mensaje: clean,
          plantaUsuarioId: selectedPlantId || null,
        }),
      });
      const json = (await res.json()) as {
        reply?: string;
        origenMotor?: string;
        modelUsed?: string;
        matchedSpecies?: { id: string; nombreComun: string } | null;
        analysis?: {
          id: string;
          origenMotor: string;
          especieDetectada: string | null;
          estadoSalud: string | null;
          mensajeUsuario: string | null;
          resultadoDiagnostico: string;
          createdAt: string;
          plantaUsuario?: { apodo: string } | null;
        };
        message?: string;
      };

      if (!res.ok || !json.reply) {
        setChatError(json.message ?? "No se pudo obtener respuesta.");
        return;
      }

      const engineLabel =
        json.origenMotor === "OLLAMA_LOCAL"
          ? `Ollama local (${json.modelUsed})`
          : "Motor local experto";

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          text: json.reply!,
          meta: engineLabel,
          speciesLink: json.matchedSpecies ?? null,
        },
      ]);

      if (json.analysis) {
        const a = json.analysis;
        setHistory((prev) => [
          {
            id: a.id,
            origenMotor: a.origenMotor,
            especieDetectada: a.especieDetectada,
            estadoSalud: a.estadoSalud,
            mensajeUsuario: a.mensajeUsuario,
            resultadoDiagnostico: a.resultadoDiagnostico,
            createdAt: a.createdAt,
            plantaApodo: a.plantaUsuario?.apodo ?? null,
          },
          ...prev.slice(0, 14),
        ]);
      }
      router.refresh();
    } catch {
      setChatError("Error de conexión al consultar a Plantie.");
    } finally {
      setSendingChat(false);
    }
  }

  async function handleRuleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setRunningRule(true);
    setRuleError(null);
    setRuleResult(null);

    try {
      const res = await fetch("/api/diagnostics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantaUsuarioId: rulePlantId || null,
          sintomaClave,
          sustratoEstado,
          actualizarSaludPlanta: Boolean(rulePlantId && updateHealth),
        }),
      });
      const json = (await res.json()) as {
        rule?: RuleDiagnosisCard["rule"];
        suggestedHealth?: string;
        analysis?: {
          id: string;
          origenMotor: string;
          especieDetectada: string | null;
          estadoSalud: string | null;
          mensajeUsuario: string | null;
          resultadoDiagnostico: string;
          createdAt: string;
          plantaUsuario?: { apodo: string } | null;
        };
        message?: string;
      };

      if (!res.ok || !json.rule) {
        setRuleError(json.message ?? "No se pudo generar el diagnóstico.");
        return;
      }

      setRuleResult({
        rule: json.rule,
        suggestedHealth: json.suggestedHealth ?? "ATENCION",
      });

      if (json.analysis) {
        const a = json.analysis;
        setHistory((prev) => [
          {
            id: a.id,
            origenMotor: a.origenMotor,
            especieDetectada: a.especieDetectada,
            estadoSalud: a.estadoSalud,
            mensajeUsuario: a.mensajeUsuario,
            resultadoDiagnostico: a.resultadoDiagnostico,
            createdAt: a.createdAt,
            plantaApodo: a.plantaUsuario?.apodo ?? null,
          },
          ...prev.slice(0, 14),
        ]);
      }
      router.refresh();
    } catch {
      setRuleError("Error de conexión al guardar diagnóstico.");
    } finally {
      setRunningRule(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Asistente Plantie</h1>
          <p className="text-sm text-gray-600">
            Consultor agronómico local con reglas verificadas y respaldo de Ollama opcional.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5E9] px-3 py-1 text-xs font-semibold text-[#1B5E20]">
          <Cpu className="h-3.5 w-3.5" />
          {aiMode === "ollama"
            ? `Ollama (${ollamaModel}) + Fallback`
            : "Motor Local (100% gratis)"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-green-100 bg-white p-1.5 shadow-xs">
        <button
          type="button"
          onClick={() => setTab("chat")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
            tab === "chat"
              ? "bg-[#2E7D32] text-white"
              : "text-gray-600 hover:bg-[#F7FAF7]"
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          Chat Plantie
        </button>
        <button
          type="button"
          onClick={() => setTab("rules")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
            tab === "rules"
              ? "bg-[#2E7D32] text-white"
              : "text-gray-600 hover:bg-[#F7FAF7]"
          }`}
        >
          <Stethoscope className="h-4 w-4" />
          Diagnóstico guiado
        </button>
      </div>

      {tab === "chat" ? (
        <section className="space-y-3 rounded-2xl border border-green-100 bg-white p-4 shadow-sm">
          {userPlants.length > 0 ? (
            <div>
              <label className="block text-xs font-semibold text-gray-700">
                Planta de contexto (opcional)
              </label>
              <select
                value={selectedPlantId}
                onChange={(e) => setSelectedPlantId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-200 bg-[#F7FAF7] px-3 py-2 text-xs text-gray-800 focus:border-[#2E7D32] focus:outline-none"
              >
                <option value="">Consulta general sobre mi espacio</option>
                {userPlants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.apodo} ({p.ubicacion})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="max-h-80 space-y-2.5 overflow-y-auto rounded-xl bg-[#F7FAF7] p-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#2E7D32] text-white"
                      : "border border-green-100 bg-white text-gray-800 shadow-xs"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-[#2E7D32]">
                      <Bot className="h-3 w-3" />
                      <span>{m.meta ?? "Plantie"}</span>
                    </div>
                  ) : null}
                  <p className="whitespace-pre-line">{m.text}</p>
                  {m.speciesLink ? (
                    <Link
                      href={`/guia/${m.speciesLink.id}`}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#E8F5E9] px-2.5 py-1 text-[11px] font-semibold text-[#1B5E20] hover:underline"
                    >
                      <Sparkles className="h-3 w-3" />
                      Ver ficha de {m.speciesLink.nombreComun}
                    </Link>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sendingChat}
                onClick={() => sendChatMessage(q)}
                className="rounded-full border border-green-200 bg-[#F7FAF7] px-2.5 py-1 text-[11px] font-medium text-[#1B5E20] hover:bg-[#E8F5E9]"
              >
                {q}
              </button>
            ))}
          </div>

          {chatError ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
              {chatError}
            </p>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendChatMessage(messageInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="Preguntale a Plantie sobre síntomas, riego o especies..."
              className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sendingChat || messageInput.trim().length < 2}
              aria-label="Enviar consulta"
              className="inline-flex items-center gap-1 rounded-xl bg-[#2E7D32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {sendingChat ? "..." : "Enviar"}
            </button>
          </form>
        </section>
      ) : (
        <section className="space-y-4 rounded-2xl border border-green-100 bg-white p-4 shadow-sm">
          <form onSubmit={handleRuleSubmit} className="space-y-3">
            {userPlants.length > 0 ? (
              <div>
                <label className="block text-xs font-semibold text-gray-700">
                  ¿Qué planta querés diagnosticar? (opcional)
                </label>
                <select
                  value={rulePlantId}
                  onChange={(e) => setRulePlantId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
                >
                  <option value="">Consulta general</option>
                  {userPlants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.apodo} ({p.ubicacion})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-semibold text-gray-700">
                Síntoma principal observado
              </label>
              <select
                value={sintomaClave}
                onChange={(e) => setSintomaClave(e.target.value as SintomaClave)}
                className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-[#2E7D32] focus:outline-none"
              >
                {SINTOMAS_CLAVE.map((s) => (
                  <option key={s} value={s}>
                    {SINTOMA_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700">
                Estado del sustrato al tacto
              </label>
              <div className="mt-1 grid gap-2 sm:grid-cols-3">
                {ESTADOS_SUSTRATO.map((est) => (
                  <button
                    key={est}
                    type="button"
                    onClick={() => setSustratoEstado(est)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                      sustratoEstado === est
                        ? "border-[#2E7D32] bg-[#E8F5E9] font-semibold text-[#1B5E20]"
                        : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {SUSTRATO_LABELS[est]}
                  </button>
                ))}
              </div>
            </div>

            {rulePlantId ? (
              <label className="flex items-center gap-2 text-xs text-gray-700">
                <input
                  type="checkbox"
                  checked={updateHealth}
                  onChange={(e) => setUpdateHealth(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2E7D32]"
                />
                Actualizar automáticamente el estado de salud de la planta en Mi Huerta
              </label>
            ) : null}

            {ruleError ? (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                {ruleError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={runningRule}
              className="w-full rounded-xl bg-[#2E7D32] py-2.5 text-sm font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-60"
            >
              {runningRule ? "Analizando..." : "Obtener diagnóstico local"}
            </button>
          </form>

          {ruleResult ? (
            <div className="space-y-2 rounded-2xl border border-green-200 bg-[#F7FAF7] p-4 text-xs text-gray-800">
              <div className="flex items-center gap-1.5 font-bold text-[#1B5E20]">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Resultado del motor agronómico
              </div>
              <p>
                <strong>Causa probable:</strong> {ruleResult.rule.causaProbable}
              </p>
              <p>
                <strong>Acción inmediata:</strong> {ruleResult.rule.accionInmediata}
              </p>
              <p>
                <strong>Prevención:</strong> {ruleResult.rule.prevencion}
              </p>
            </div>
          ) : null}
        </section>
      )}

      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wide text-gray-600">
            Historial reciente ({history.length})
          </h2>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#2E7D32]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Guardado en tu SQLite local
          </span>
        </div>

        {history.length === 0 ? (
          <div className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-white p-4 text-xs text-gray-600">
            <CheckCircle2 className="h-4 w-4 text-[#2E7D32]" />
            Todavía no registraste diagnósticos ni consultas.
          </div>
        ) : (
          <div className="space-y-2">
            {history.slice(0, 8).map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-green-100 bg-white p-3.5 text-xs shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-semibold text-[#1B5E20]">
                    {item.origenMotor}
                    {item.plantaApodo ? ` · ${item.plantaApodo}` : ""}
                  </span>
                  <span className="text-[11px] text-gray-500">
                    {new Date(item.createdAt).toLocaleDateString("es-AR")}
                  </span>
                </div>
                {item.mensajeUsuario ? (
                  <p className="mt-1 font-medium text-gray-900">
                    {item.mensajeUsuario}
                  </p>
                ) : null}
                <p className="mt-1 line-clamp-3 whitespace-pre-line text-gray-600">
                  {item.resultadoDiagnostico}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
