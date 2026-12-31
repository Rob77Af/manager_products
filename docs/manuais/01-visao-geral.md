# 01 — Visão Geral (Dashboard)

**Rota:** `/` · **Contexto:** App (Global) + Resumo do Projeto Ativo

## Para que serve & Quando usar
A **Visão Geral** é a torre de controle do Manager-Products. Use-a ao abrir o CMS no início do dia para bater o olho em:
- Quantos projetos estão online;
- Quantas tarefas abertas e ideias na triagem existem;
- Qual foi seu último registro na Agenda;
- Como está o consumo semanal de tokens de IA;
- Qual é o próximo passo pendente no fluxo de conteúdo do **Projeto Ativo**.

---

## Pré-requisitos
- Estar autenticado no painel.
- Ter o banco PostgreSQL (`DATABASE_URL`) configurado. Caso o banco atinja cota ou fique indisponível, o painel exibe um aviso amigável com link para `/api/v1/health`.

---

## Mapa da Tela

A página é dividida em **4 grandes seções**:

### 1. Operação Global do App (4 cards no topo)
- **Projetos:** total de projetos cadastrados, quantos estão `online` e qual é o projeto ativo. Clicar leva para `/projects`.
- **Roadmap & Triagem:** número de tarefas ainda abertas (`todo` + `in_progress`) e um alerta em âmbar caso haja itens aguardando na caixa de **Triagem**. Clicar leva para `/roadmap`.
- **Agenda de Trabalho:** quantidade de registros recentes e a data do último dia registrado. Clicar leva para `/agenda`.
- **Consumo Semanal IA:** percentual usado do orçamento semanal de tokens e multiplicador de pico (`spikeRatio`). A borda fica amarela (`warning`) ou vermelha (`critical`) em caso de alerta. Clicar leva para `/logs#ai-metrics`.

### 2. Bloco Dedicado do Projeto Ativo
Mostra o nome, status (`online`, `degraded`, `offline`), URL base e última latência em ms do projeto selecionado na barra lateral:
- **Atalhos no cabeçalho:** quantidade de API Keys ativas (link para `/api-keys`) e botão **Trocar Projeto** (`/projects`).
- **Links Rápidos do Projeto:** permite abrir ou editar links externos úteis daquele projeto.
- **Fluxo de Produção de Conteúdo (Passo 1 a Passo 4):** exibe apenas os módulos **habilitados** para o projeto ativo, com contadores em tempo real:
  - *Passo 1 · Blog & CMS*: matérias em revisão e publicadas.
  - *Capa · Strategic Daily*: quantos dos 7 slots de capa estão preenchidos.
  - *Criação · Storyboard*: total de roteiros/escaletas no projeto.
  - *Passo 2 · Estúdio Gráfico*: total de imagens pendentes (capas de blog sem imagem + cenas de vídeo sem arte).
  - *Passo 3 · Social Hub & Vídeo*: itens na fila e vídeos MP4 já prontos.
  - *Passo 4 · Publicação Automática*: quantas das 4 redes sociais têm webhook ativo.

### 3. Monitor de IAs & Provedores (App)
Tabela compacta com o consumo de chamadas e tokens por provedor de IA configurado no App, com link para `/logs#ai-metrics`.

### 4. Atividade Recente do App
Lista dos últimos 8 eventos de auditoria (`audit_logs`) mostrando origem (`source`), projeto vinculado (ou `Geral`), ação executada, status e data/hora. Link para `/logs`.

---

## Dicas & Erros Comuns
- **Não está vendo os cards de Blog/Social/Estúdio no bloco do Projeto Ativo?** Verifique se você selecionou o projeto correto na barra lateral e se os módulos estão ativados em `/projects`.
- **Card de Consumo Semanal IA em vermelho?** Clique nele para ir direto ao detalhamento por provedor em `/logs#ai-metrics` e identificar o que consumiu mais tokens.
