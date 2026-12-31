# 04 — Projetos

**Rota:** `/projects` · **Contexto:** App (Global)

## Para que serve & Quando usar
A tela **Projetos** é onde você cadastra, configura, monitora e alterna entre os produtos ou canais gerenciados pelo Manager-Products. Cada projeto funciona como um espaço isolado com seus próprios conteúdos, páginas, galeria, chaves de API e módulos habilitados.

---

## Conceito Importante: Os 2 Tipos de Projeto

Ao cadastrar (ou editar) um projeto, você escolhe entre dois perfis:

| Tipo | Quando usar | Comportamento padrão |
|---|---|---|
| **App / Produto Web** (`app`) | Sites, SaaS, portais ou apps com servidor próprio (ex.: TS1) | Possui URL base, endpoint de Health Check (`/api/health`) e vem com **todos os 5 módulos opcionais ativados**. |
| **Conteúdo / Websérie / Editorial** (`content`) | Canais de vídeo, webséries ou projetos puramente editoriais sem site próprio | URL e Health Check são opcionais; ativa por padrão `Roteiros & Cenas`, `Estúdio Gráfico` e `Social Hub`. |

---

## Mapa da Tela

- **Botão `Novo Projeto`:** abre o formulário de cadastro.
- **Cards de Projetos:** cada projeto cadastrado mostra:
  - Nome, `slug` único, badge de status (`online`, `degraded`, `offline`) e tipo (`App` ou `Conteúdo`);
  - Botão **Entrar / Ativar Projeto** (define este projeto como **Projeto Ativo** na barra lateral);
  - Botão **Ping / Health Check** (para projetos com URL, testa o endpoint e atualiza status e latência em ms);
  - **Alternador de Tipo** (`App` ↔ `Conteúdo`);
  - **Seletor de Módulos Visíveis:** botões individuais para ligar/desligar os 5 módulos opcionais na barra lateral (`Blog & CMS`, `Diagramação Daily`, `Roteiros & Cenas`, `Estúdio Gráfico`, `Social Hub`);
  - **Links Rápidos do Projeto:** adicione/remova atalhos externos (site, repositório, Figma, analytics) que aparecem na barra lateral e na Visão Geral;
  - Botão **Excluir** (remove o projeto e suas API Keys associadas).

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Cadastrar um novo projeto
1. Acesse **`/projects`** e clique em **Novo Projeto**.
2. Escolha o **Tipo de Projeto** (`App / Produto Web` ou `Conteúdo / Websérie / Editorial`).
3. Preencha o **Nome** — o campo **Slug** é preenchido automaticamente em formato URL-safe (você pode ajustar antes de salvar).
4. Se for um App Web, informe a **URL Base** (ex.: `https://meuapp.com`) e o **Endpoint de Health** (padrão `/api/health`).
5. Marque quais **Módulos** deseja deixar visíveis no menu lateral.
6. Clique em **Criar Projeto**.

### 2. Limpar o menu lateral escondendo módulos não usados
1. No card do projeto em `/projects`, localize a seção de **Módulos**.
2. Clique nos módulos que você **não usa** nesse projeto para desativá-los (ex.: desligar `Diagramação Daily` em um projeto que não tem jornal).
3. A barra lateral se atualiza imediatamente. Os dados não são apagados — você pode reativar o módulo quando quiser.

### 3. Verificar se um projeto web está no ar (Ping)
1. No card do projeto, clique no botão de **Ping / Health Check**.
2. O CMS consulta `<baseUrl>/<healthEndpoint>`, registra o resultado em `/logs` e atualiza o status (`online`/`degraded`/`offline`) e a latência.

### 4. Adicionar Links Rápidos na barra lateral
1. No card do projeto (ou na Visão Geral), localize o bloco **Links Rápidos**.
2. Informe um rótulo curto (ex.: `Produção`, `Vercel`, `Repo`) e a URL completa (`https://...`).
3. Os 4 primeiros links aparecem direto abaixo do seletor de Projeto Ativo na sidebar.

---

## Conexões com Outros Módulos
- **Barra Lateral:** o dropdown *Projeto Ativo* e os itens de *Fluxo de Conteúdo* refletem exatamente o que é configurado aqui.
- **API Keys (`/api-keys`):** toda chave de API pertence a um projeto específico e usa o `slug` do projeto nas rotas `/api/v1/projects/[slug]/*`.

---

## Dicas & Erros Comuns
- **Atenção ao excluir um projeto:** a exclusão remove também as API Keys vinculadas. Só exclua projetos de teste ou realmente descontinuados.
- **Módulo bloqueado?** Se você tentar abrir uma URL direta (ex.: `/daily-layout`) para um projeto onde esse módulo está desativado, o CMS exibirá um aviso de módulo desabilitado com atalho para reativá-lo em `/projects`.
