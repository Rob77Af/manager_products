# 09 — Roteiros & Cenas

**Rota:** `/scripts` · **Contexto:** Projeto Ativo (requer módulo `scripts` habilitado em `/projects`)

## Para que serve & Quando usar
O módulo **Roteiros & Cenas** (`ScriptsWorkbench`) é o estúdio de pré-produção audiovisual do CMS. Use-o quando quiser criar **episódios de websérie, Shorts/Reels 9:16, vídeos de YouTube, carrosséis ou threads** a partir do zero — separando texto corrido, decupagem cena a cena e diagramação visual preliminar antes de enviar para arte e vídeo.

---

## Mapa da Tela

### Lista de Roteiros & Templates Prontos
- **Barra lateral/lista de roteiros do projeto:** busca por título/tags, indicador de status, botão **Duplicar** e **Excluir**.
- **Templates Iniciais (`Starter Templates`):** crie um roteiro já estruturado em 1 clique:
  - *Episódio Websérie (4 Atos)* — YouTube / Vídeo longo;
  - *Short / Reel 9:16 (60s)* — TikTok / Reels / Shorts (Gancho + Desenvolvimento + CTA);
  - E demais modelos rápidos disponíveis na tela.

### As 3 Abas do Editor
1. **Aba `Roteiro`:**
   - Metadados: Título, Plataforma (`youtube`, `tiktok`, `instagram`, `x`), Formato (`short`, `video`, `reel`, `carousel`, `thread`, `post`), Sinopse e Hashtags/Tags;
   - Editor do texto corrido do roteiro em formato estruturado (`CENA:`, `LOCAÇÃO:`, `NARRAÇÃO:`).
2. **Aba `Cenas` (Decupagem / Escaleta):**
   - Lista ordenada de cenas com botões **Subir / Descer**, **Adicionar Cena** e **Remover**;
   - Cada cena possui:
     - **Duração (segundos)** (soma automaticamente a duração total do vídeo);
     - **Título da Cena**, **Locação** e **Personagens**;
     - **Tipo de Plano (`shotType`)**: `Plano aberto`, `Plano médio`, `Close-up`, `Câmera na mão`, `Split-screen`, `Telemetria / GC`, `Drone / Externa`;
     - **Narração** (texto falado) e **Texto na Tela (`onScreenText`)**;
     - **Prompt Visual (`visualPrompt`)**: descrição em inglês usada para gerar a arte da cena (com gerador/otimizador de prompt integrado).
3. **Aba `Diagramação` (Storyboard Preliminar):**
   - Escolha o **Template de Layout** de cada cena:
     - `Quadro Cheio` (`full`)
     - `Tarja Inferior` (`lower-third`)
     - `Dividido Esq.` (`split-left`)
     - `Dividido Dir.` (`split-right`)
     - `Cartela / Manchete` (`headline-card`)
   - Campo **Notas de Diagramação / Direção** (`layoutNotes`) e visualização prévia do enquadramento com a imagem vinculada à cena.

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Criar um novo roteiro a partir de um template
1. Acesse **`/scripts`**.
2. Clique em **Novo Roteiro** ou escolha um dos **Templates Iniciais** (ex.: *Short / Reel 9:16 (60s)*).
3. Na aba **Roteiro**, ajuste título, plataforma, formato, sinopse e o texto base.
4. Clique em **Salvar**.

### 2. Decupar e ajustar as cenas
1. Vá para a aba **Cenas**.
2. Ajuste a **duração em segundos**, **narração**, **texto na tela** e **enquadramento (`shotType`)** de cada cena.
3. Reordene cenas com as setas **Subir / Descer** ou adicione novas cenas.
4. Preencha ou gere o **Prompt Visual** de cada cena para facilitar a produção no Estúdio Gráfico.
5. Clique em **Salvar**.

### 3. Definir a diagramação e seguir para Arte/Vídeo
1. Abra a aba **Diagramação** e escolha o `layoutTemplate` de cada cena (ex.: `headline-card` na abertura, `lower-third` no desenvolvimento).
2. Salve o roteiro.
3. Use os atalhos no topo para seguir para o **Estúdio Gráfico (`/graphic-studio`)** (onde suas cenas sem imagem já aparecerão na fila) ou para o **Social Hub (`/social`)** para montar o vídeo final.

---

## Conexões com Outros Módulos
- **Estúdio Gráfico (`/graphic-studio`):** todas as cenas sem imagem aparecem automaticamente na **Fila de Imagens** do Estúdio para você produzir e salvar direto na cena.
- **Social Hub (`/social`):** os roteiros salvos aqui compartilham a mesma estrutura de `social_posts`, aparecendo prontos no Social Hub para abrir o **Video Studio 9:16** e publicar.

---

## Dicas & Erros Comuns
- **Duplique roteiros que funcionaram bem:** use o botão **Duplicar** para manter o mesmo ritmo de cenas e templates em novos episódios de uma série.
- **Fique de olho no tempo total:** para Shorts/Reels, mantenha a soma das durações das cenas abaixo de 60 segundos.
