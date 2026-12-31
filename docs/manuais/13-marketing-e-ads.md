# 13 — Marketing & Ads

**Rota:** `/marketing` · **Contexto:** Projeto Ativo

## Para que serve & Quando usar
O módulo **Marketing & Ads** centraliza todo o controle de aquisição de tráfego pago e orgânico do projeto ativo — permitindo configurar **Pixels de Tracking sem deploy**, gerar **links com UTMs**, gerenciar **testes A/B de Criativos** e acompanhar **KPIs de Campanhas** (CTR, CPA, investimento, cliques e conversões).

---

## Mapa da Tela (As 5 Abas)

1. **Aba `Campanhas` (`campaigns`):**
   - Painel consolidado de KPIs no topo: **Investido (`spent`)**, **Impressões**, **Cliques**, **Conversões**, **CTR (%)** e **CPA**;
   - Cadastro e edição de campanhas por canal (`Meta Ads`, `Google Ads`, `TikTok Ads`, etc.), objetivo (`leads`, tráfego, vendas), status, orçamento total/diário, página de destino (`/pages`), `utm_campaign` e resultados.
2. **Aba `Gerador de UTMs` (`utm`):**
   - Monta automaticamente URLs rastreáveis usando a `baseUrl` do projeto + a **Página Destino** escolhida de `/pages`;
   - Presets rápidos (*Meta Stories*, *Google Search*, *TikTok Ads*, *Instagram Bio*) e campos `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`;
   - **Copiar Link** em 1 clique e **Salvar no Histórico** para reutilizar ou auditar depois.
3. **Aba `Criativos A/B` (`creatives`):**
   - Cadastre variantes (`A`, `B`, ...) vinculadas a uma campanha, escolhendo formato (`feed_4_5`, `stories_9_16`, etc.), imagem direto da **Galeria**, Headline, Texto Principal, CTA (ex.: `ALISTAR-SE`), URL de destino e status (`testing`, `winner`, `paused`).
4. **Aba `Pixels & Tracking` (`pixels`):**
   - Configure os IDs de rastreamento do projeto sem tocar em código:
     - **Meta Pixel ID** (apenas números);
     - **Google Analytics 4 (GA4)** (`G-...`);
     - **Google Ads Conversion ID** (`AW-...`);
     - **TikTok Pixel ID**.
   - O site conectado lê `site-config.tracking` automaticamente e injeta os scripts na Home (`/`) e em todas as Landing Pages (`/p/[slug]`).
5. **Aba `Guia Prático` (`guide`):**
   - Referência embutida com o passo a passo rápido de lançamento de campanhas.

---

## Passo a Passo (Do Zero ao Anúncio no Ar)

### 1. Configurar os Pixels (faça 1 vez por projeto)
1. Vá em **`/marketing` → aba `Pixels & Tracking`**.
2. Cole os IDs das plataformas que você usa (Meta, GA4, Google Ads, TikTok).
3. Clique em **Salvar Pixels**.

### 2. Criar a Campanha e o Link com UTMs
1. Garanta que sua Landing Page está publicada em **`/pages`**.
2. Na aba **`Campanhas`**, clique em **Nova Campanha**, defina canal, objetivo, orçamento, Página Destino e nome da `utm_campaign` (ex.: `gp-monaco-2026`).
3. Vá na aba **`Gerador de UTMs`**, selecione a mesma Página Destino, aplique um preset ou preencha os parâmetros, clique em **Copiar Link** e **Salvar no Histórico**.

### 3. Registrar e comparar Criativos A/B
1. Produza ao menos 2 variações de arte no **Estúdio Gráfico (`/graphic-studio`)** e salve na **Galeria**.
2. Na aba **`Criativos A/B`**, clique em **Novo Criativo** para cadastrar a variante **A** e depois a variante **B** usando o link com UTM correspondente (`utm_content=criativo-a` / `criativo-b`).
3. Conforme os dados chegarem do gerenciador de anúncios, atualize as métricas na campanha e marque o criativo vencedor como `winner`.

---

## Conexões com Outros Módulos
- **Páginas & Layout (`/pages`):** fornece as Landing Pages de destino e recebe os Pixels via `site-config`.
- **Galeria de Imagens (`/gallery`) e Estúdio Gráfico (`/graphic-studio`):** fornecem as artes usadas nos Criativos A/B.
- **Documentação complementar:** veja também [MARKETING_GUIDE.md](../MARKETING_GUIDE.md) no repositório.

---

## Dicas & Erros Comuns
- **Nunca anuncie com link "cru":** sem UTMs você não consegue distinguir no GA4 qual criativo ou plataforma trouxe as conversões.
- **URL base vazia no gerador de UTMs?** Cadastre a `URL Base` do projeto em **`/projects`** para o gerador montar links completos com `https://...`.
