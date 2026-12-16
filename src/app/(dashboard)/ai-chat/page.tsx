import AiModelSwitcher from "@/components/ai-model-switcher/ai-modeli-swircher";
import { PageHeader } from "@/components/ui/page-header";

export default function AiChatPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Modelos IA (Free)"
        description="Teste e alterne entre provedores gratuitos (NVIDIA NIM e OpenRouter) usando o padrão Adapter via /api/chat."
      />
      <AiModelSwitcher endpoint="/api/chat" />
    </div>
  );
}
