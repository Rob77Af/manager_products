# 15 — API Keys & Integrações

**Rota:** `/api-keys` · **Contexto:** Projeto Ativo

## Para que serve & Quando usar
O módulo **API Keys** gera e revoga chaves de autenticação exclusivas para o **Projeto Ativo**. É por meio dessas chaves que seus aplicativos (como o TS1), scripts, workflows (GitHub Actions, Make, n8n) e o agente **Muse** consomem e enviam dados de forma segura para o Manager-Products.

---

## Mapa da Tela

- **Botão `Gerar API Key`:** abre o formulário para criar uma nova chave com escopos `read` e `write`.
- **Banner Verde de Chave Recém-Gerada:** exibe o token completo **uma única vez** com botão **Copiar**. Por segurança, o CMS armazena apenas o hash da chave no banco — depois de fechar ou recarregar a página, ela não pode ser vista novamente.
- **Lista de Chaves Cadastradas:** mostra nome da chave, prefixo mascarado (`keyPrefix••••`), status (`active` ou `revoked`), data do último uso e botão **Revogar**.

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Gerar uma chave para conectar seu app ou automação
1. Certifique-se de que o **Projeto Ativo** na barra lateral é o projeto certo.
2. Acesse **`/api-keys`** e clique em **Gerar API Key**.
3. Dê um nome descritivo indicando onde ela será usada (ex.: `Produção Vercel`, `Agente Muse`, `GitHub Actions`).
4. Clique em **Gerar API Key** e clique imediatamente em **Copiar**.
5. Cole a chave nas variáveis de ambiente do aplicativo cliente (nunca commite chaves no Git!).

### 2. Revogar uma chave comprometida ou antiga
1. Localize a chave na lista e clique em **Revogar**.
2. Confirme a ação. A revogação é imediata: qualquer requisição futura usando aquela chave retornará erro de autenticação (`401`).

---

## Principais Endpoints Disponíveis

### API v1 do Projeto (Header `x-api-key: <sua-chave>`)
| Endpoint | Finalidade |
|---|---|
| `GET /api/v1/health` | Diagnóstico de saúde do CMS e banco |
| `GET /api/v1/projects/[slug]/site-config` | Entrega páginas (`/pages`), background da Home e Pixels de Tracking (`/marketing`) |
| `GET /api/v1/projects/[slug]/blog` | Lista matérias publicadas do Blog |
| `POST /api/v1/projects/[slug]/blog/automate` | Dispara automação/clipping de blog |
| `POST /api/v1/projects/[slug]/blog/report` | Recebe reportes de erro dos leitores em uma matéria |
| `GET/POST /api/v1/projects/[slug]/social` | Consulta ou cria itens na fila do Social Hub |
| `GET/POST /api/v1/projects/[slug]/tasks` | Integração de tarefas com o Roadmap |
| `POST /api/v1/projects/[slug]/roadmap/triage` | Envia novas ideias/bugs direto para a Triagem |
| `GET/POST /api/v1/projects/[slug]/agenda` | Consulta ou registra dias na Agenda |
| `POST /api/v1/projects/[slug]/ping` | Executa health check do projeto |

### Integração Muse (Header `Authorization: Bearer <sua-chave>`)
| Endpoint | Finalidade |
|---|---|
| `GET /api/muse/health` | Verifica conectividade da integração Muse |
| `GET /api/muse/contexto` | Retorna contexto editorial e autores ativos do projeto |
| `POST /api/muse/pautas/import` | Importa lotes de pautas estruturadas (sempre com status `pauta`) |
| `GET /api/muse/pautas/recentes` | Lista pautas recentes já importadas |

### Rotas de Cron Automático
- `/api/v1/cron/morning-briefing` — gera o briefing e a agenda matinal automaticamente.
- `/api/v1/cron/publish-social` — dispara posts agendados (`scheduled`) do Social Hub nos webhooks configurados.

---

## Dicas & Erros Comuns
- **Perdeu a chave que gerou?** Não é possível recuperá-la. Simplesmente revogue a antiga e gere uma nova com o mesmo nome.
- **Erro 401/403 nas chamadas?** Confira se você enviou `x-api-key` nas rotas `/api/v1/*` ou `Authorization: Bearer <chave>` nas rotas `/api/muse/*`, e se o `[slug]` da URL corresponde ao projeto dono da chave.
