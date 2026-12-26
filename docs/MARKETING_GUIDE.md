# Guia Prático — Módulo Marketing & Ads (`manager_products`)

Este guia mostra passo a passo como usar o módulo **Marketing & Ads** (`/marketing`) para planejar, lançar, rastrear e otimizar campanhas pagas e orgânicas nos seus projetos administrados (como o **TS1**), sem precisar mexer em código nem fazer deploy.

---

## Fluxo Completo em 5 Passos (Do Zero ao Anúncio no Ar)

### Passo 1 — Prepare a Landing Page em `/pages`
Antes de comprar tráfego, defina para onde o visitante vai cair:
- Use a **Home (`/`)** ou crie uma **Landing Page dedicada** em `/p/[slug]` (ex.: `/p/gp-monaco-2026`).
- No `/pages`, você pode usar um **Template Inicial** (*Landing de Campanha / GP*), adicionar links no Hero (`heroActions` — ex.: *ALISTAR-SE* apontando para `/invite`) e ativar blocos como **Métricas**, **Bento Grid** e **Banner CTA**.
- Confirme que a página está marcada como **Publicada** e teste abrindo pelo botão **Abrir**.

### Passo 2 — Configure os Pixels na aba `Pixels & Tracking`
Os pixels avisam o Meta (Instagram/Facebook), Google e TikTok quem visitou sua página e quem converteu:
1. Vá em **`/marketing` → aba `Pixels & Tracking`**.
2. Preencha os IDs que você utilizar:
   - **Meta Pixel ID**: apenas números (ex.: `123456789012345`). Encontre em *Meta Events Manager → Fontes de Dados → Configurações*.
   - **Google Analytics 4 (GA4)**: começa com `G-` (ex.: `G-ABC123DEF4`). Encontre em *GA4 → Administrador → Fluxos de Dados*.
   - **Google Ads Conversion ID**: começa com `AW-` (ex.: `AW-123456789`). Encontre em *Google Ads → Ferramentas → Tag do Google*.
   - **TikTok Pixel ID**: código alfanumérico em *TikTok Ads Manager → Ativos → Eventos*.
3. Clique em **Salvar Pixels**.
4. O projeto administrado (`ts1`) lê `site-config.tracking` automaticamente e injeta os scripts na Home (`/`) e em todas as Landing Pages `/p/[slug]` — **sem precisar de deploy**.

### Passo 3 — Crie Links Rastreáveis na aba `Gerador de UTMs`
Nunca coloque o link "cru" no anúncio — sempre use um link com **UTMs** para saber exatamente qual canal e qual criativo trouxe cada clique:
1. Vá em **`/marketing` → aba `Gerador de UTMs`**.
2. Escolha a **Página Destino** (ex.: `/p/gp-monaco-2026` ou `/`).
3. Use um preset rápido (*Meta Stories*, *Google Search*, *TikTok Ads*, *Instagram Bio*) ou preencha:
   - `utm_source`: plataforma (ex.: `meta`, `google`, `tiktok`, `instagram`)
   - `utm_medium`: tipo de tráfego (ex.: `paid_social`, `cpc`, `bio`, `referral`)
   - `utm_campaign`: nome da campanha (ex.: `gp-monaco-2026`)
   - `utm_content`: variação do criativo (ex.: `criativo-a-video`, `criativo-b-card`)
4. Clique em **Copiar Link** (para colar no Gerenciador de Anúncios) e em **Salvar no Histórico**.

### Passo 4 — Monte Criativos na aba `Criativos A/B`
Para descobrir o que converte mais, teste sempre **pelo menos 2 variantes (A e B)** com imagem ou headline diferente:
1. Crie suas artes no **Estúdio Gráfico** (`/graphic-studio`) e salve na **Galeria**.
2. Vá em **`/marketing` → aba `Criativos A/B` → `+ Novo Criativo A/B`**.
3. Selecione a arte direto da Galeria (ou faça upload), defina **Variante A / B / C**, **Formato** (`4:5`, `9:16`, `16:9`, `1:1`), **Headline**, **Copy** e **CTA**.
4. Conforme os resultados chegarem, marque o melhor criativo como **Campeão (Winner)** e pause os de baixa performance.

### Passo 5 — Cadastre e Acompanhe na aba `Campanhas & KPIs`
1. Clique em **Nova Campanha** e preencha nome, canal, objetivo, Landing Page vinculada, orçamento diário/total e `utm_campaign`.
2. Diariamente (ou ao fim de cada semana), atualize **Gasto**, **Impressões**, **Cliques** e **Conversões** com os dados do Meta/Google/TikTok Ads.
3. O painel calcula automaticamente:
   - **CTR (%)** = `(Cliques ÷ Impressões) × 100` — mede o poder de atração do criativo. *(Referência: > 1,5% em Meta/TikTok e > 4% em Google Search são bons sinais.)*
   - **CPC (R\$)** = `Gasto ÷ Cliques` — custo de cada visita.
   - **CPA (R\$)** = `Gasto ÷ Conversões` — custo de cada lead/alistamento.

---

## Checklist Rápido Antes de Ligar um Anúncio Pago
- [ ] Landing Page (`/p/[slug]` ou `/`) abre rápido no celular (teste no **Preview Mobile** do `/pages`).
- [ ] Botão principal (CTA) leva para o destino certo (`/invite`, `#login`, etc.).
- [ ] Pixel salvo em `Pixels & Tracking` e validado com a extensão *Meta Pixel Helper* ou *Google Tag Assistant*.
- [ ] Link do anúncio está com parâmetros **UTM** preenchidos.
- [ ] Pelo menos **2 criativos (Variante A e B)** preparados para teste.
