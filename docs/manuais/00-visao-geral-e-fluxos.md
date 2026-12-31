# 00 — Visão Geral do CMS & Fluxos Ponta a Ponta

Se você está se perdendo entre tantas telas no **Manager-Products**, comece por aqui. Este guia explica a lógica de organização do painel e mostra **em qual ordem usar os módulos** para cada tipo de tarefa.

---

## 1. A Regra de Ouro: App (Global) vs. Projeto Ativo

A barra lateral esquerda divide o CMS em **dois blocos bem claros**:

| Bloco | Onde fica na sidebar | Como funciona |
|---|---|---|
| **App (Global)** | Parte superior (`Visão Geral`, `Roadmap & Triagem`, `Agenda`, `Projetos`, `Modelos IA`, `Tutoriais`) | Funciona **para todos os projetos juntos** ou de forma independente (ex.: você vê todas as tarefas do Roadmap e filtra por projeto quando quiser). |
| **Projeto Ativo** | Abaixo do seletor **Projeto Ativo** (`Fluxo de Conteúdo` e `Infra do Projeto`) | Tudo o que você abre aqui (Blog, Pautas, Estúdio Gráfico, Galeria, Páginas, Marketing, Social, API Keys, Logs) **só mostra dados do projeto selecionado no dropdown**. |

> **Dica de ouro:** Antes de criar uma matéria, imagem ou página, olhe o card **Projeto Ativo** na barra lateral para ter certeza de que está no projeto certo!

### Recursos úteis da Barra Lateral
- **Recolher menu (Desktop):** use o ícone no topo direito da sidebar para deixá-la compacta só com ícones (a preferência fica salva no navegador).
- **Links Rápidos:** logo abaixo do seletor de Projeto Ativo aparecem até 4 atalhos externos do projeto (ex.: site em produção, GitHub, Figma). Clique em **Editar** para gerenciá-los em `/projects`.
- **Módulos visíveis:** alguns itens (`Blog & CMS`, `Pautas Muse`, `Diagramação Daily`, `Roteiros & Cenas`, `Estúdio Gráfico`, `Social Hub`) só aparecem se estiverem **ativados** para aquele projeto em `/projects`. Se um menu sumiu, ative o módulo lá.
- **Banner de Consumo de IA (topo da tela):** mostra o consumo semanal consolidado de tokens de IA do App, alertando em amarelo/vermelho caso o uso se aproxime do orçamento configurado.

---

## 2. Os 4 Fluxos Ponta a Ponta do Dia a Dia

### Fluxo A — Produção Editorial (Pauta → Blog → Capa do Jornal)
Ideal para portais e jornais como o *Strategic Daily*:
1. **Receber/Revisar pautas:** vá em **`/pautas`** (Pautas Muse) para revisar lotes enviados pelo agente Muse e clique em **Criar rascunho no Blog**. *(Ou vá direto em `/blog` e crie/gere uma matéria).*
2. **Editar e publicar:** em **`/blog`**, revise texto, subtítulo (deck), categoria, autor e use a IA de reescrita se precisar.
3. **Produzir capa:** envie a imagem de capa pelo **`/graphic-studio`** (Estúdio Gráfico) ou selecione da **`/gallery`** (Galeria de Imagens).
4. **Montar a capa do jornal:** vá em **`/daily-layout`** (Diagramação Daily) e distribua as matérias publicadas nos 7 slots do espelho de capa.

### Fluxo B — Vídeo Curto 9:16 & Redes Sociais (Roteiro → Artes → Vídeo → Publicação)
Ideal para Reels, TikTok, Shorts e posts sociais:
1. **Criar o roteiro:** comece em **`/scripts`** (Roteiros & Cenas) para estruturar título, texto falado e lista de cenas. *(Ou crie direto no `/social` a partir de uma matéria do Blog).*
2. **Gerar/tratar imagens das cenas:** use o **`/graphic-studio`** (Estúdio Gráfico) para aplicar presets visuais, buscar fotos no Wikimedia ou customizar prompts de IA e salvar na **`/gallery`**.
3. **Montar e renderizar o vídeo:** em **`/social`** (Social Hub), abra o **Video Studio**, ajuste o Brand Kit (cores, tipografia, duração, legenda) e gere o vídeo 9:16.
4. **Distribuir automaticamente:** configure os webhooks na aba **Conexões** do `/social` (Make, n8n ou Zapier) e agende/publique.

### Fluxo C — Campanha de Aquisição (Landing Page → Pixels → UTMs → Criativos)
Ideal para campanhas pagas ou lançamentos:
1. **Criar a página de destino:** em **`/pages`** (Páginas & Layout), monte uma Landing Page usando blocos ou código customizado (com ajuda do **AI Design**), visualize no **Live Preview** e marque como **Publicada**.
2. **Criar artes dos anúncios:** gere as variações visuais no **`/graphic-studio`** e salve na **`/gallery`**.
3. **Configurar tracking e links:** em **`/marketing`** (Marketing & Ads), cadastre seus Pixels (Meta, GA4, Google Ads, TikTok), gere os links com **UTMs** e registre os **Criativos A/B** e campanhas.

### Fluxo D — Gestão & Operação Diária (Triagem → Roadmap → Agenda)
Ideal para organizar o trabalho técnico e de produto:
1. **Capturar ideias soltas:** jogue qualquer ideia rápida na aba **Triagem (Inbox)** em **`/roadmap`**. A IA classifica automaticamente a etiqueta (`bug`, `feature`, `infra`, etc.).
2. **Promover para execução:** quando decidir fazer, promova o item da Triagem para o **Roadmap** com data e prioridade.
3. **Registrar o dia:** em **`/agenda`**, gere o **Briefing & Agenda de Hoje** ou registre manualmente entregas e commits do dia.
4. **Monitorar saúde:** acompanhe status online, API Keys e logs em **`/`**, **`/api-keys`** e **`/logs`**.
