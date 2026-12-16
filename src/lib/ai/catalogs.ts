/**
 * lib/ai/catalog.ts
 * Contrato e catálogo compartilhados entre cliente e servidor.
 * NÃO coloque chaves nem URLs sensíveis aqui: este arquivo vai para o navegador.
 *
 * Modelos gratuitos mudam com frequência. Confira os IDs em build.nvidia.com e
 * openrouter.ai/models. A interface também aceita um ID digitado à mão.
 */

export type Role = "system" | "user" | "assistant";

export interface ChatMessage {
  role: Role;
  content: string;
}

export interface ModelOption {
  id: string;
  label: string;
}

export type ProviderId = "nvidia" | "openrouter";

export interface ProviderMeta {
  id: ProviderId;
  label: string;
  models: ModelOption[];
}

export interface ChatRequest {
  providerId: ProviderId;
  model: string;
  messages: ChatMessage[];
}

export const CATALOG: Record<ProviderId, ProviderMeta> = {
  nvidia: {
    id: "nvidia",
    label: "NVIDIA NIM",
    models: [
      { id: "z-ai/glm-5.3-flash", label: "GLM 5.3 Flash" },
      { id: "moonshotai/kimi-k2.6", label: "Kimi K2.6" },
    ],
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter (gratuitos)",
    models: [{ id: "recursive/flint-v1.0:free", label: "Flint v1.0 (free)" }],
  },
};

export const MODEL_ID_PATTERN = /^[\w.\-:/]{1,100}$/;
export const MAX_MESSAGES = 50;
export const MAX_CHARS = 40_000;