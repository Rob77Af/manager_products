# 14 — Social Hub & Video Studio

**Rota:** `/social` · **Contexto:** Projeto Ativo (requer módulo `social` habilitado em `/projects`)

## Para que serve & Quando usar
O **Social Hub & Vídeo** concentra os **Passos 3 e 4 do fluxo de conteúdo**: gerenciar a fila de posts e vídeos 9:16 (`YouTube`, `TikTok`, `Instagram`, `X`), personalizar a identidade visual do vídeo (**Brand Kit** e **Video Studio**), renderizar o MP4 final e **publicar automaticamente via Webhooks** (Make, n8n ou Zapier) ou Cron agendado.

---

## Mapa da Tela (As 3 Abas)

### 1. Aba `Fila / Posts` (`queue`)
- **Filtros:** por plataforma (`Todas`, `YouTube`, `TikTok`, `Instagram`, `X`) e toggle **Somente Video Kits** (mostra apenas posts que possuem áudio ou cenas).
- **Botão `Novo Post`:** cria ou edita manualmente um post/roteiro com plataforma, formato (`short`, `video`, `reel`, `carousel`, `thread`, `post`), título, legenda (`caption`), roteiro (`scriptMd`), hashtags, data de agendamento (`scheduledAt`), URL da mídia MP4 (`mediaUrl`), URL publicada e status (`idea`, `draft`, `scheduled`, `published`, `archived`).
- **Ações por Card de Video Kit / Post:**
  - **Editor de Cenas (`SceneImageEditor`):** visualize cada cena, troque a imagem ou abra direto no Estúdio Gráfico;
  - **Abrir Video Studio (`VideoStudioModal`):** abre o estúdio interativo com **preview animado 9:16** (`VideoStudioPreview`), ajustes finos por vídeo (override de cores, legendas, transições, posicionamento) e controle de cenas;
  - **Clonar para outra plataforma (`cloneVideoKitForPlatformAction`):** duplica um Video Kit já pronto adaptando o perfil para outra rede (ex.: clonar um TikTok para YouTube Shorts ou Instagram Reels);
  - **Renderizar Vídeo MP4 (`triggerRenderVideoAction`):** dispara a renderização do vídeo final;
  - **Publicar Agora (`publishSocialPostNowAction`):** envia o payload do post imediatamente para o webhook configurado daquela rede;
  - **Baixar Áudio / MP4** quando disponíveis.

### 2. Aba `Brand Kit de Vídeo` (`brand-kit`)
- `VideoBrandKitPanel`: define o padrão visual global de todos os vídeos do projeto (cores primária/destaque, tipografia, marca d'água/logo, estilo de legendas e tarjas). Qualquer vídeo novo herda esse Brand Kit automaticamente.

### 3. Aba `Conexões` (`connections`)
- `SocialConnectionsPanel`: configura os **Webhooks de publicação automática** para cada uma das 4 redes sociais (`YouTube`, `TikTok`, `Instagram`, `X`) usando ferramentas como **Make**, **n8n** ou **Zapier**, com chave de ativação (`isActive`) por plataforma.

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Configurar o Brand Kit e as Conexões (1 vez por projeto)
1. Acesse **`/social`** e abra a aba **Brand Kit de Vídeo** para salvar as cores, fonte e identidade dos seus vídeos 9:16.
2. Abra a aba **Conexões**, cole a URL do Webhook do seu cenário no Make/n8n/Zapier para cada rede desejada e marque como **Ativa**.

### 2. Finalizar e renderizar um Video Kit 9:16
1. Na aba **Fila**, localize o Video Kit (criado a partir do `/blog` ou `/scripts`).
2. Confira se todas as cenas têm imagem (se faltar alguma, clique para tratar no `/graphic-studio` ou troque no `SceneImageEditor`).
3. Clique em **Video Studio** para revisar o preview 9:16 e fazer ajustes finos se necessário.
4. Clique em **Renderizar MP4** e aguarde a conclusão (o link final aparece no card).

### 3. Agendar ou Publicar nas Redes
- **Publicação imediata:** clique em **Publicar Agora** no card do post (requer conexão ativa na aba `Conexões`).
- **Publicação agendada:** edite o post, defina a data/hora em **Agendamento (`scheduledAt`)**, mude o status para **`scheduled`** e salve. O cron `/api/v1/cron/publish-social` cuidará do disparo automático.
- **Reaproveitar em outra rede:** clique em **Clonar para plataforma** para gerar uma cópia pronta para Reels/Shorts/TikTok sem refazer o trabalho.

---

## Conexões com Outros Módulos
- **Blog & CMS (`/blog`):** gera Packs Sociais e Video Kits 9:16 direto para cá.
- **Roteiros & Cenas (`/scripts`):** cria roteiros estruturados que aparecem nesta fila.
- **Estúdio Gráfico (`/graphic-studio`):** produz e envia as imagens de cada cena.
- **Cron (`/api/v1/cron/publish-social`) e Logs (`/logs`):** processam agendamentos e registram cada disparo de webhook.

---

## Dicas & Erros Comuns
- **Botão `Publicar Agora` falhou?** Verifique na aba **Conexões** se o webhook daquela plataforma específica está preenchido e com o toggle **Ativo** ligado.
- **Link do GitHub Actions no campo `mediaUrl`:** enquanto o vídeo ainda está sendo renderizado pelo workflow, o sistema reconhece que ainda não é o MP4 final pronto para download/publicação e aguarda a conclusão.
