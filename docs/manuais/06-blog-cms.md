# 06 — Blog & CMS

**Rota:** `/blog` · **Contexto:** Projeto Ativo (requer módulo `blog` habilitado em `/projects`)

## Para que serve & Quando usar
O **Blog & CMS** é a redação principal do projeto ativo. Use-o para:
- Criar, editar, revisar e publicar matérias em Markdown;
- Rodar a **Automação de Clipping** (gera matérias automaticamente a partir de pautas/fontes);
- **Reescrever textos com IA** diretamente no editor (usando modelos gratuitos);
- Transformar uma matéria pronta em **Pacote Social** ou **Video Kit 9:16** (com escolha de voz masculina `R.Valente` ou feminina `C.Mendes`);
- Acompanhar matérias com **reportes de erro** enviados pelos leitores.

---

## Mapa da Tela

### Abas de Filtro (com contadores)
- **Todas (`all`)**: lista completa de matérias do projeto.
- **Revisão (`pending_review`)**: matérias geradas por automação ou aguardando aprovação editorial.
- **Publicadas (`published`)**: matérias já visíveis no site/API do projeto.
- **Rascunhos (`draft`)**: textos em construção (incluindo rascunhos promovidos de `/pautas`).
- **Sem Capa (`no_cover`)**: matérias que ainda precisam de imagem de capa (ótima lista para enviar ao Estúdio Gráfico).
- **Reportadas (`reported`)**: matérias que receberam reporte de erro via `/api/v1/projects/[slug]/blog/report`.

### Barra de Busca & Ações no Topo
- **Busca:** filtra em tempo real por título, categoria ou slug.
- **Botão `Nova Matéria`:** abre o formulário editorial com modo **Editar** e modo **Pré-visualizar (Preview)**.
- **Botão `Automação / Clipping`:** abre o painel para rodar a geração automática de matéria (opcionalmente informando um tópico específico).

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Criar ou editar uma matéria manualmente
1. Clique em **Nova Matéria** (ou no botão **Editar** de uma matéria existente).
2. Preencha:
   - **Título** e **Slug** (se deixar o slug vazio, ele é gerado automaticamente);
   - **Subtítulo / Deck** (chamada curta exibida abaixo do título);
   - **Categoria** (padrão `Editorial F1`) e **Autor** (padrão `TS1 Editorial`);
   - **URL da Imagem de Capa** (você pode colar uma URL ou produzir a capa no `/graphic-studio`);
   - **Status** (`draft`, `pending_review`, `published` ou `archived`);
   - **Conteúdo em Markdown** (use `##`, `###`, listas e negrito).
3. Alterne para a aba **Preview** no editor para conferir a leitura e clique em **Salvar**.

### 2. Reescrever ou revisar o texto com IA dentro do editor
1. Com o editor aberto (em uma matéria nova ou existente), clique no botão **Reescrever com IA** (ícone varinha mágica).
2. O painel do `AiModelSwitcher` abre ao lado já carregado com o título, subtítulo e Markdown atuais.
3. Escolha um dos **4 presets rápidos**:
   - *Reescrever completa*
   - *Tom jornalístico*
   - *Revisar clareza*
   - *Versão enxuta*
   *(Ou digite uma instrução personalizada).*
4. Clique em **Aplicar no conteúdo** para substituir o Markdown do editor pela versão gerada pela IA e salve.

### 3. Gerar uma matéria automática via Clipping
1. Clique no botão **Automação / Clipping** no topo da tela.
2. Opcionalmente, digite um **Tópico/Assunto** (ou deixe vazio para usar o clipping automático das fontes configuradas).
3. Execute a automação. A matéria gerada entra para revisão — você pode abri-la, revisar, ajustar a capa e publicar.

### 4. Transformar uma matéria em Video Kit 9:16 ou Pack Social
1. No card da matéria desejada, clique em **Gerar Video Kit 9:16** (ícone filme/claquete) ou **Gerar Pack Social**.
2. Para Video Kit, escolha a voz de narração no modal:
   - **Masculina (`R.Valente`)**
   - **Feminina (`C.Mendes`)**
3. Aguarde a confirmação no topo com o link direto para abrir o resultado no **Social Hub (`/social`)**.

---

## Conexões com Outros Módulos
- **Pautas Muse (`/pautas`):** pautas revisadas lá podem ser convertidas em rascunhos aqui em 1 clique.
- **Diagramação Daily (`/daily-layout`):** puxa as matérias publicadas deste módulo para montar os 7 slots da capa do jornal.
- **Estúdio Gráfico (`/graphic-studio`):** a fila de capas pendentes lista automaticamente as matérias que estão na aba **Sem Capa**.
- **Social Hub (`/social`):** recebe os packs sociais e Video Kits 9:16 gerados a partir das matérias.
- **API pública (`/api/v1/projects/[slug]/blog`):** entrega as matérias publicadas para o site cliente.

---

## Dicas & Erros Comuns
- **Matéria não aparece no site?** Verifique se o status está como **`published`** (rascunhos e itens em `pending_review` não vão ao ar).
- **Faltando capa?** Use a aba **Sem Capa** para ver rapidamente tudo que precisa passar pelo Estúdio Gráfico.
