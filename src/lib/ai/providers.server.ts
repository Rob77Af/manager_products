/**
 * lib/ai/providers.server.ts
 * Strategy + Adapter: cada provedor implementa a mesma interface.
 * "server-only" faz o build falhar se algum componente cliente importar este arquivo.
 *
 * Variáveis de ambiente (.env.local):
 *   NVIDIA_API_KEY=...
 *   OPENROUTER_API_KEY=...
 */
import type { ChatMessage, ProviderId } from "./catalogs";

export interface ProviderAdapter {
  id: ProviderId;
  chat(model: string, messages: ChatMessage[], signal?: AbortSignal): Promise<string>;
}

function createOpenAICompatibleAdapter(cfg: {
  id: ProviderId;
  label: string;
  baseUrl: string;
  apiKeyEnv: string;
  extraHeaders?: Record<string, string>;
}): ProviderAdapter {
  return {
    id: cfg.id,
    async chat(model, messages, signal) {
      const apiKey = process.env[cfg.apiKeyEnv];
      if (!apiKey) throw new Error(`Variável ${cfg.apiKeyEnv} não definida no servidor.`);

      const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          ...cfg.extraHeaders,
        },
        body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: 2048 }),
      });

      if (!res.ok) {
        const detail = (await res.text()).slice(0, 200);
        throw new Error(`${cfg.label} respondeu ${res.status}: ${detail}`);
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error(`${cfg.label} devolveu uma resposta vazia.`);
      return content;
    },
  };
}

// Para adicionar um provedor: inclua o ID em catalog.ts e um adapter aqui.
export const ADAPTERS: Record<ProviderId, ProviderAdapter> = {
  nvidia: createOpenAICompatibleAdapter({
    id: "nvidia",
    label: "NVIDIA NIM",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    apiKeyEnv: "NVIDIA_API_KEY",
  }),
  openrouter: createOpenAICompatibleAdapter({
    id: "openrouter",
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    apiKeyEnv: "OPENROUTER_API_KEY",
    extraHeaders: { "X-Title": "ManagerBookings Dev" },
  }),
};