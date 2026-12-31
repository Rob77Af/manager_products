# 07 — Pautas Muse

**Rota:** `/pautas` e `/pautas/[id]` · **Contexto:** Projeto Ativo (requer módulo `blog` habilitado)

## Para que serve & Quando usar
O módulo **Pautas Muse** é a mesa de entrada editorial das pautas enviadas automaticamente pelo agente **Muse** via API REST (`/api/muse/pautas/import`).

> **Regra editorial de segurança:** nenhuma pauta enviada pela Muse é publicada automaticamente. **Todas entram com status `pauta`** para revisão humana antes de virar rascunho no Blog.

---

## Mapa da Tela

### Filtros combináveis
- **Turno / Lote (`slot`):** `Todos`, `Manhã`, `Tarde`, `Noite`, `Extra`.
- **Status:** `Pauta` (âmbar), `Rascunho` (índigo), `Publicada` (verde) ou `Descartada` (cinza).
- **Tipo de artigo (`articleType`):** filtra entre pautas padrão e formatos específicos enviados pela Muse.
- **Data:** filtro por data de geração no fuso horário de São Paulo (`America/Sao_Paulo`).
- **Busca livre:** pesquisa em título, `external_id`, categoria, ângulo, resumo e nome/byline do autor.

### Painel de Autores Muse (`Autores`)
- Botão no topo que abre o gerenciador de **Autores Virtuais da Muse**:
  - **Seed de Autores:** popula os autores padrão de forma segura e idempotente (sem duplicar existentes);
  - **Avatar:** permite colar URL ou fazer upload direto de imagem (até ~700KB) para cada autor;
  - **Ativo / Inativo:** liga ou desliga o autor na rotação editorial.

### Página de Detalhe (`/pautas/[id]`)
Ao clicar em uma pauta, você abre o dossiê completo com:
- Sugestões de título, fatos checados, citações (`quotes`), ângulo editorial e fontes;
- Candidatos de imagens sugeridos (sem download automático — seguro contra SSRF);
- Rascunho em Markdown renderizado de forma segura (`SafeMarkdownPreview`).

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Revisar o lote do dia e promover para o Blog
1. Acesse **`/pautas`** e filtre pelo turno desejado (ex.: `Manhã`) e status `Pauta`.
2. Clique em uma pauta para ler o dossiê completo em `/pautas/[id]`.
3. Se aprovar a pauta, clique em **Criar rascunho no Blog**.
4. O CMS cria automaticamente uma matéria em **`/blog`** com status `draft`, vinculada à origem Muse, e atualiza o status da pauta para `rascunho`.
5. Se não quiser cobrir o tema, clique em **Descartar** (status `descartada`).

### 2. Configurar ou atualizar os Autores Virtuais
1. Na tela `/pautas`, clique em **Autores** para abrir o painel.
2. Se a lista estiver vazia, clique em **Popular / Seed Autores**.
3. Para adicionar foto/avatar a um autor, cole a URL ou clique no seletor de arquivo (imagem leve até 700KB).
4. Use o botão de alternância para ativar ou desativar autores conforme a linha editorial.

---

## Conexões com Outros Módulos
- **Blog & CMS (`/blog`):** recebe os rascunhos promovidos a partir das pautas aprovadas.
- **API Keys (`/api-keys`):** o agente Muse autentica nas rotas `/api/muse/*` usando uma chave gerada em `/api-keys` (com escopos `read` e `write`) ou o token `MUSE_API_TOKEN`.

---

## Dicas & Erros Comuns
- **Nenhuma pauta aparecendo?** Verifique se está no **Projeto Ativo** correto (as pautas são associadas ao projeto da API Key utilizada na importação) e limpe o filtro de data.
- **Avatar recusado no upload?** O limite de upload direto em Data URL é de ~700KB. Comprima a imagem antes ou use uma URL externa.
