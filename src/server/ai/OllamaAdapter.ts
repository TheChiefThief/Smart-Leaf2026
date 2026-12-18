export interface OllamaChatRequest {
  systemPrompt: string;
  userMessage: string;
  timeoutMs?: number;
}

export interface OllamaChatResponse {
  content: string;
  model: string;
}

export function getActiveAiMode(): "local" | "ollama" {
  return process.env.AI_MODE === "ollama" ? "ollama" : "local";
}

export function getOllamaConfig(): { baseUrl: string; model: string } {
  return {
    baseUrl: (process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/+$/, ""),
    model: process.env.OLLAMA_MODEL || "qwen2.5:1.5b",
  };
}

/**
 * Adaptador liviano opcional hacia una instancia local de Ollama (/api/chat).
 * Si AI_MODE !== "ollama" o si Ollama no responde, retorna null para activar
 * el fallback silencioso hacia el motor experto local sin costo ni errores.
 */
export async function queryOllamaChat(
  params: OllamaChatRequest
): Promise<OllamaChatResponse | null> {
  if (getActiveAiMode() !== "ollama") {
    return null;
  }

  const { baseUrl, model } = getOllamaConfig();
  const timeoutMs = params.timeoutMs ?? 8000;

  try {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: params.userMessage },
        ],
      }),
    });

    if (!res.ok) return null;

    const json = (await res.json()) as {
      message?: { content?: string };
      response?: string;
    };

    const content = (json.message?.content ?? json.response ?? "").trim();
    if (!content) return null;

    return { content, model };
  } catch {
    return null;
  }
}
