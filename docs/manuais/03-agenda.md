# 03 — Agenda de Trabalho

**Rota:** `/agenda` · **Contexto:** App (Global, com filtro por projeto)

## Para que serve & Quando usar
A **Agenda de Trabalho** é o seu diário executivo de entregas, commits e planejamento diário entre todos os projetos. Ela combina:
- **Registros manuais** do que você construiu ou planejou em cada dia;
- **Briefing & Agenda Automática** (que pode ser disparado sob demanda na tela ou via cron diário das 05:00).

---

## Mapa da Tela

- **Botão `Gerar Briefing & Agenda de Hoje`:** executa o serviço de *Morning Briefing* imediatamente, consolidando o estado dos projetos/tarefas e registrando o resumo do dia.
- **Botão `Registrar Dia`:** abre o formulário no topo da página para cadastrar ou editar um dia de trabalho.
- **Barra de Contexto (Filtro por Projeto):** filtre registros por `Todos`, `Geral (App)` ou por um projeto específico.
- **Totalizadores:** exibem a quantidade de **Registros exibidos** e o total de **Commits contabilizados** dentro do filtro atual.
- **Linha do tempo de registros:** cartões ordenados por data (mais recente primeiro), com opções de **Editar** (carrega os dados de volta no formulário no topo) e **Excluir**.

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Gerar o planejamento/briefing do dia com 1 clique
1. Acesse **`/agenda`**.
2. Clique em **Gerar Briefing & Agenda de Hoje** no canto superior direito.
3. Aguarde a confirmação verde no topo com o resumo gerado. O registro aparecerá na lista.

### 2. Registrar manualmente o trabalho de um dia
1. Clique em **Registrar Dia**.
2. Selecione a **Data** (por padrão vem preenchida com a data de hoje).
3. Escolha o **Projeto** associado (ou deixe vazio para `Geral (App)`).
4. Preencha:
   - **Título:** resumo curto do foco do dia (ex.: *"Entrega do Video Studio 9:16"*);
   - **Commits:** quantidade de commits feitos no dia (opcional, numérico);
   - **Resumo (Summary):** principais entregas concluídas;
   - **Notas (Notes):** pendências, bloqueios ou próximos passos.
5. Salve o formulário.

### 3. Editar um registro existente
1. Localize o card do dia na lista.
2. Clique em **Editar** — a tela rola suavemente para o topo com o formulário já preenchido.
3. Faça os ajustes e salve novamente.

---

## Conexões com Outros Módulos
- **Visão Geral (`/`):** mostra a contagem de registros recentes e a data do último dia registrado.
- **Cron Automático (`/api/v1/cron/morning-briefing`):** dispara automaticamente o briefing matinal para manter a agenda atualizada mesmo sem você clicar manualmente.
- **API v1 (`/api/v1/projects/[slug]/agenda`):** permite consultar ou enviar registros de agenda via integração externa.

---

## Dicas & Erros Comuns
- **Use a Agenda como "memória de longo prazo":** anotar em 2 linhas o que ficou pendente no fim do expediente evita perder tempo no dia seguinte tentando lembrar onde parou.
- **Filtro ativo preenche o projeto do novo registro:** se você estiver filtrando por um projeto específico e clicar em *Registrar Dia*, o formulário já pré-seleciona aquele projeto.
