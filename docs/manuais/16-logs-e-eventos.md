# 16 — Logs & Eventos

**Rota:** `/logs` · **Contexto:** Projeto Ativo

## Para que serve & Quando usar
A tela **Logs, Telemetria & Consumo de IA** reúne em um único lugar:
1. O **monitor completo de consumo semanal de IA** do projeto ativo (tokens, picos diários, projeção semanal, erros `429` de rate limit, taxa de fallback e síntese de áudio TTS);
2. A **tabela de auditoria dos últimos 50 eventos** (`audit_logs`), essencial para depurar webhooks, chamadas de API, health checks e ações administrativas.

---

## Mapa da Tela

### Seção 1 — Métricas de IA · Janela Semanal (`#ai-metrics`)
- **Alerta de Saúde do Orçamento:** faixa verde (normal), amarela (`warning`) ou vermelha (`critical`) explicando se o ritmo atual está dentro da meta semanal configurada em `AI_WEEKLY_TOKEN_BUDGET`.
  > *Nota:* essa meta é um controle interno de orçamento configurado por você — não consulta o saldo financeiro da sua conta no provedor externo.
- **4 Cards de KPIs:**
  - **Tokens na Semana:** barra de progresso e percentual consumido da meta semanal;
  - **Hoje vs. Média Recente:** compara o consumo de hoje com a média dos dias anteriores e exibe o multiplicador de pico (`spikeRatio`);
  - **Projeção Semanal:** estima quantos tokens serão consumidos em 7 dias mantendo o ritmo atual, além de mostrar quantos erros `429` (rate limit) e qual % de fallback ocorreram hoje;
  - **Chamadas & Áudio TTS:** total de execuções de IA na semana e caracteres sintetizados em áudio (TTS para os vídeos).
- **Gráfico de Barras Diário (Últimos 7 dias · BRT):** barras que destacam em âmbar os dias que passaram de 1,5x a média diária.
- **Tabela por Provedor (`AiProvidersTable`):** quebra o consumo entre cada provedor de IA utilizado.

### Seção 2 — Tabela de Logs & Eventos (Últimos 50 registros)
Mostra os eventos mais recentes do **Projeto Ativo** em ordem cronológica inversa:
- **Origem (`source`)** (ex.: `admin`, `api`, `cron`, `webhook`);
- **Ação (`action`)** executada;
- **Status** (`ok`, `error`, `warning`, etc.);
- **Detalhes / Metadados** e **Data/Hora**.

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Investigar por que o alerta de IA ficou amarelo ou vermelho
1. Clique no banner de consumo de IA no topo do CMS (ou acesse **`/logs#ai-metrics`**).
2. Leia o motivo exato listado no card de alerta.
3. Olhe o **Gráfico de Barras Diário** para ver em qual dia ocorreu o pico.
4. Confira a tabela por provedor e o indicador de `429 hoje` / `Fallback hoje` para saber se algum provedor gratuito atingiu limite de requisições.

### 2. Depurar uma integração de API ou Webhook que falhou
1. Selecione o projeto desejado no seletor **Projeto Ativo**.
2. Acesse **`/logs`** e role até a tabela de **Eventos**.
3. Procure registros recentes com status de erro (`error`) para ver a ação exata e o horário da falha.

---

## Conexões com Outros Módulos
- **Banner Global de Consumo de IA (topo de todas as telas):** aponta diretamente para `/logs#ai-metrics`.
- **Visão Geral (`/`):** exibe um resumo dos últimos 8 eventos globais de todos os projetos; `/logs` aprofunda nos últimos 50 eventos do projeto ativo.
- **API Keys (`/api-keys`), Social Hub (`/social`) e Projetos (`/projects`):** todas as autenticações, disparos de webhook e pings gravam rastro aqui.

---

## Dicas & Erros Comuns
- **Ajustar o teto semanal de alertas:** altere a variável de ambiente `AI_WEEKLY_TOKEN_BUDGET` na Vercel / `.env.local` se quiser um alerta mais conservador ou mais folgado.
- **Não achou o log de um evento?** Lembre-se de que `/logs` filtra pelo **Projeto Ativo**. Se o evento ocorreu em outro projeto, troque o projeto no dropdown da barra lateral.
