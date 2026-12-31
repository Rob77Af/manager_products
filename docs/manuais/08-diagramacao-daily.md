# 08 — Diagramação Daily

**Rota:** `/daily-layout` · **Contexto:** Projeto Ativo (requer módulo `daily-layout` habilitado em `/projects`)

## Para que serve & Quando usar
A **Diagramação Daily** é a mesa de espelho de capa do jornal (*Strategic Daily*). Em vez de deixar a capa do portal ordenada apenas por data, aqui você decide exatamente **qual matéria ocupa cada uma das 7 posições da primeira página**, define a data/subtítulo da edição e oculta matérias que não devem aparecer no preenchimento automático.

---

## Os 7 Slots da Capa

| Slot | Rótulo no Espelho | Função editorial |
|---|---|---|
| `lead` | **MANCHETE** | Destaque principal no topo da edição |
| `feature` | **ILUSTRADA** | Matéria em destaque com foto grande |
| `teaser1` | **CHAMADA 1** | Primeira chamada secundária |
| `teaser2` | **CHAMADA 2** | Segunda chamada secundária |
| `teaser3` | **CHAMADA 3** | Terceira chamada secundária |
| `bottom` | **INFERIOR** | Faixa inferior de fechamento da capa |
| `side` | **LATERAL** | Coluna lateral complementar |

> **Como funciona o preenchimento híbrido:** todo slot que você preencher manualmente fica travado como **`manual`**. Os slots deixados vazios são completados automaticamente (`auto`) pelas matérias publicadas mais recentes da data da edição (exceto as que você marcou como **ocultas**).

---

## Mapa da Tela

- **Cabeçalho da Edição:** campo de **Data da Edição** (opcional — filtra o preenchimento automático para aquele dia) e **Subtítulo da Edição**.
- **Espelho Visual dos 7 Slots:** mostra em tempo real qual matéria está em cada posição, indicando se veio de escolha `manual` ou `auto`.
  - Clicar em um slot o torna o **Slot Ativo** para receber a próxima matéria clicada;
  - Botão **Trocar com Manchete** (`swapWithLead`): promove qualquer slot direto para `MANCHETE` trocando de lugar com a anterior;
  - Botão **Limpar slot (`X`)**: volta o slot para preenchimento automático.
- **Banco de Matérias (com filtros):**
  - Filtre por **Status** (padrão `published`), **Categoria**, **Capa** (`Todas`, `Com capa`, `Sem capa`) e **Busca**;
  - Botão **Atribuir ao slot ativo**;
  - Botão **Ocultar / Exibir (`Olho`)**: impede que uma matéria específica entre no preenchimento automático da capa.
- **Botões `Salvar Espelho` e `Resetar`:** salva as alterações no metadata do projeto (um indicador de alterações pendentes avisa quando há edições não salvas) ou limpa toda a diagramação voltando ao modo 100% automático.

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Fechar a edição do dia em 2 minutos
1. Acesse **`/daily-layout`**.
2. Confira (ou ajuste) a **Data da Edição** e o **Subtítulo**.
3. Clique no slot **MANCHETE** no espelho de capa.
4. No banco de matérias ao lado/abaixo, clique na matéria principal do dia para encaixá-la na manchete.
5. Repita para **ILUSTRADA** (prefira matérias filtradas em `Com capa`), **CHAMADAS 1–3**, **INFERIOR** e **LATERAL** — ou deixe alguns slots em branco para preenchimento automático.
6. Clique em **Salvar Espelho**.

### 2. Trocar a Manchete rapidamente
1. Se uma matéria já está em `CHAMADA 1` ou `ILUSTRADA` e virou o assunto principal do dia, clique no ícone de **Trocar com Manchete** (`ArrowUpDown`) no card dela.
2. Clique em **Salvar Espelho**.

### 3. Tirar uma matéria antiga da capa sem despublicá-la
1. Localize a matéria no banco de matérias.
2. Clique no ícone de **Ocultar da capa** (`EyeOff`). Ela continua publicada no blog, mas não será puxada pelo preenchimento automático da capa.
3. Salve o espelho.

---

## Conexões com Outros Módulos
- **Blog & CMS (`/blog`):** fornece todas as matérias exibidas no banco de seleção.
- **Estúdio Gráfico (`/graphic-studio`):** se uma matéria escolhida para `MANCHETE` ou `ILUSTRADA` estiver sem capa, use o atalho para o Estúdio Gráfico para produzir a imagem.
- **Visão Geral (`/`):** mostra o contador `X/7 posições definidas na capa`.

---

## Dicas & Erros Comuns
- **Esqueceu de clicar em `Salvar Espelho`?** As alterações ficam apenas na prévia local até você salvar. Sempre confira se o botão de salvar confirmou a gravação antes de sair.
- **Slot ficou vazio no preview?** Se você preencheu uma **Data da Edição** específica e não há matérias publicadas naquela data, o preenchimento automático não terá candidatas — limpe a data da edição ou atribua as matérias manualmente.
