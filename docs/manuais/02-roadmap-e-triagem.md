# 02 — Roadmap & Triagem

**Rota:** `/roadmap` · **Contexto:** App (Global, com filtro por projeto)

## Para que serve & Quando usar
O módulo **Roadmap & Triagem** é o gerenciador de tarefas e ideias do Manager-Products. Ele separa o que você **já decidiu executar** (*Roadmap*) das ideias soltas ou bugs recém-descobertos que ainda precisam ser avaliados (*Triagem / Inbox*), contando com **classificação automática de etiquetas via IA gratuita**.

---

## Mapa da Tela

### Abas principais
- **Roadmap:** tarefas planejadas com status (`todo`, `in_progress`, `done`), prioridade (`low`, `medium`, `high`), data agendada e etiqueta.
- **Triagem (Inbox):** caixa de entrada para anotar ideias rápidas, melhorias ou bugs sem poluir o roadmap principal.

### Filtros disponíveis
- **Filtro por Projeto:** `Todos`, `Geral (App)` ou qualquer projeto cadastrado.
- **Filtro por Status** (na aba Roadmap): `Todos`, `A fazer`, `Em andamento`, `Concluído`.
- **Filtro por Etiqueta (Tag):** exibe automaticamente as tags presentes nos itens listados (ex.: bug, feature, ui, infra, conteúdo).

### Seletor de IA de Classificação
Permite escolher o **Provedor** (ex.: NVIDIA NIM, OpenRouter) e o **Modelo gratuito** usado quando você pede para a IA sugerir ou reclassificar a etiqueta de uma tarefa ou ideia.

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Capturar uma ideia rápida na Triagem
1. Clique no botão **Nova Ideia (Triagem)** no topo da tela.
2. Escolha o **Projeto** (ou deixe em `Geral (App)`).
3. Digite o **Título** e opcionalmente as **Notas**.
4. Em **Etiqueta**, deixe em `Automática (IA)` ou clique em **Analisar com IA** para pré-visualizar qual tag a IA sugere antes de salvar.
5. Escolha a prioridade e salve. O item vai direto para a aba **Triagem**.

### 2. Promover uma ideia da Triagem para o Roadmap
1. Acesse a aba **Triagem**.
2. No card da ideia desejada, clique no botão de **Promover para Roadmap** (seta para cima/direita).
3. A ideia sai do Inbox e vira uma tarefa oficial na aba **Roadmap**, preservando título, notas, projeto e etiqueta.
4. Se a ideia não fizer mais sentido, clique em **Descartar**.

### 3. Criar e atualizar tarefas diretamente no Roadmap
1. Clique em **Nova Tarefa** no topo.
2. Preencha Projeto, Título, Descrição, Data agendada, Prioridade e Etiqueta (manual ou automática por IA).
3. Para avançar o andamento de uma tarefa existente, clique nos controles de status no card (`A fazer` → `Em andamento` → `Concluído`).
4. Para reclassificar a etiqueta de um item antigo usando o modelo de IA selecionado, clique no ícone de **Reclassificar com IA** no próprio card.

---

## Conexões com Outros Módulos
- **Visão Geral (`/`):** exibe o total de tarefas abertas e o badge âmbar de itens pendentes na Triagem.
- **Agenda (`/agenda`):** o *Briefing Matinal* considera o andamento das tarefas e projetos para montar o resumo diário.
- **API externa (`/api/v1/projects/[slug]/tasks` e `/roadmap/triage`):** apps integrados podem enviar tarefas ou itens de triagem automaticamente via API Key.

---

## Dicas & Erros Comuns
- **Sem chave de IA configurada?** O sistema não trava: ele aplica um **fallback local** baseado em palavras-chave e avisa na notificação superior que a etiqueta foi atribuída via fallback.
- **Mantenha a Triagem leve:** use a Triagem como rascunho rápido durante o dia e revise-a 1 vez por dia promovendo o que importa para o Roadmap.
