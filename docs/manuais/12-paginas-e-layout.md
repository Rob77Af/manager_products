# 12 — Páginas & Layout

**Rota:** `/pages` · **Contexto:** Projeto Ativo

## Para que serve & Quando usar
O módulo **Páginas & Layout** (`SitePagesManager`) é o construtor visual de páginas do seu projeto administrado. Com ele você edita a **Home (`/`)** e cria **Landing Pages customizadas (`/p/[slug]`)** sem mexer em código nem precisar de novo deploy — incluindo tipografia, animações, blocos modulares, trilha sonora ambiente, código HTML/CSS customizado e um assistente **AI Design**.

---

## Mapa da Tela

### Coluna / Barra de Páginas do Projeto
- Lista todas as páginas configuradas (Home `/` + páginas customizadas `/p/[slug]`).
- **Botão `Nova Página`:** cria uma Landing Page escolhendo `slug`, rótulo, título e um **Template Inicial (`Starter Template`)** (ex.: *Em branco*, *Landing de Campanha / GP*, etc.).
- **Botão `Duplicar`:** clona uma página inteira para um novo `slug` (ótimo para reaproveitar a estrutura de uma campanha anterior).
- **Importar / Exportar JSON:** permite fazer backup ou transferir o layout de uma página entre ambientes.
- **Botão `Abrir`:** abre a página publicada diretamente no domínio do projeto (`projectBaseUrl`).

### As 5 Abas do Inspetor de Edição
1. **Aba `Hero` (`hero`):**
   - Eyebrow (chapeuzinho superior), Título principal, Subtítulo, Posição do título (`titlePosition`) e lista de **Botões de Ação (`heroActions`)** com texto, link e estilo;
   - Toggles de interface: exibir/ocultar **Navbar**, **Barra de Auth** e **Footer**;
   - Status **Publicada** (ativa ou oculta a página no site);
   - **Trilha Sonora / Áudio Ambiente (`audio`):** ligue/desligue, faça upload de MP3 (até 2 MB) ou cole URL direta.
2. **Aba `Tipografia` (`typography`):**
   - **Presets Artísticos** prontos (aplicam paleta, fonte e estilo em 1 clique);
   - Fonte (`PAGE_FONT_OPTIONS`), tamanho, peso, espaçamento (`tracking`), sombra do título, largura máxima do conteúdo e animações de entrada (`PAGE_ANIMATION_OPTIONS` + easing).
3. **Aba `Background` (`background`):**
   - Escolha a imagem de fundo pela **Galeria do Projeto** (`ImageAssetPicker`) ou URL;
   - Posição, tamanho (`cover`/`contain`), filtros visuais (`BACKGROUND_FILTER_OPTIONS`) e animação de fundo (`BACKGROUND_ANIMATION_OPTIONS`).
4. **Aba `Blocos` (`blocks`):**
   - `PageBlocksEditor`: adicione, reordene e edite seções modulares abaixo do Hero (ex.: **Métricas**, **Bento Grid**, **Banner CTA**, texto rico, cards, etc.).
5. **Aba `Código` (`code`):**
   - `PageCustomCodeEditor`: adicione HTML/CSS/configurações avançadas sob medida quando precisar ir além dos blocos padrão.

### Assistente `AI Design` & `Live Preview`
- **Comando de AI Design (`/api/pages/ai-design`):** digite em português o que deseja mudar no visual ou conteúdo da página e a IA aplica ajustes estruturados no rascunho.
- **Live Preview (`PageLivePreview`):** pré-visualização interativa em tempo real lado a lado enquanto você edita.

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Criar uma Landing Page para campanha
1. Acesse **`/pages`** e clique em **Nova Página**.
2. Defina o `slug` (ex.: `gp-monaco-2026` → ficará acessível em `/p/gp-monaco-2026`), o rótulo e escolha um **Starter Template**.
3. Na aba **Hero**, ajuste Título, Subtítulo e adicione pelo menos 1 botão em **Hero Actions** (ex.: `ALISTAR-SE` → `/invite`).
4. Na aba **Background**, escolha uma imagem da **Galeria**.
5. Na aba **Blocos**, adicione ou ajuste as seções de apoio.
6. Confirme que **Publicada** está ativado, clique em **Salvar** e teste clicando em **Abrir**.

### 2. Usar o AI Design para acelerar o visual
1. No campo de comando **AI Design**, descreva a mudança desejada (ex.: *"Deixe o hero mais dramático com foco em conversão e adicione um bloco de 3 métricas"*).
2. Revise o resultado no **Live Preview** e clique em **Salvar** se gostar (ou ajuste manualmente nas abas).

---

## Conexões com Outros Módulos
- **Galeria de Imagens (`/gallery`):** alimenta o seletor de imagens para Background e Blocos.
- **Marketing & Ads (`/marketing`):** as páginas criadas aqui aparecem automaticamente no dropdown **Página Destino** das Campanhas e do **Gerador de UTMs**.
- **API de Configuração (`/api/v1/projects/[slug]/site-config`):** é o endpoint que o site cliente consulta para renderizar as páginas sem precisar de deploy.

---

## Dicas & Erros Comuns
- **Áudio acima de 2 MB recusado no upload?** Hospede o arquivo `.mp3` externamente (ex.: Cloudflare R2) e cole a URL direta no campo de áudio.
- **Mudança não apareceu no site?** Confira se clicou em **Salvar** e se a chave **Publicada** está ligada.
