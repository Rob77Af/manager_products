# 10 — Estúdio Gráfico

**Rota:** `/graphic-studio` · **Contexto:** Projeto Ativo (requer módulo `graphic-studio` habilitado em `/projects`)

## Para que serve & Quando usar
O **Estúdio Gráfico** é o **Passo 2 do fluxo de conteúdo**: o laboratório visual onde você trata fotos, aplica presets gráficos de identidade visual (como *Noir* e enquadramentos), pesquisa imagens livres no Wikimedia, customiza prompts de IA e **salva a arte pronta direto na capa da matéria do Blog, na cena do Vídeo ou na Galeria do Projeto** — sem precisar baixar e subir arquivos manualmente.

---

## Mapa da Tela

### 1. Fila de Imagens Pendentes (`StudioImageQueue`)
- Lista automaticamente tudo o que está **sem imagem** no projeto ativo:
  - Capas de matérias do **Blog & CMS** (`targetType: blog`);
  - Cenas de roteiros/vídeos do **Roteiros & Cenas / Social Hub** (`targetType: social_scene`).
- Ao salvar a arte de um item da fila, o Estúdio **avança automaticamente para o próximo item pendente** (priorizando a próxima cena do mesmo vídeo quando você está tratando cenas!).

### 2. Workbench de Edição (`GraphicStyleWorkbench`)
- Permite carregar uma foto (upload local, da **Galeria do Projeto**, ou puxada do **Wikimedia**), escolher proporção (`16:9`, `9:16`, `1:1`, `4:5`), aplicar filtros/presets de cor, vinheta, contraste, grão e exportação otimizada/comprimida automaticamente para a proporção do destino.

### 3. Ferramentas de Apoio Integradas
- **Busca Wikimedia (`WikimediaSearchPanel`):** busque fotos de domínio público / Creative Commons direto dentro do Estúdio e envie para o palco de edição em 1 clique.
- **Atalhos de IA (`QuickAiLinks`) & Customizador de Prompts (`PromptCustomizerPanel`):** monta e otimiza prompts em inglês para gerar imagens em ferramentas externas de IA.
- **Exportador de Mockups de Marca (`BrandMockupExporter`):** gera mockups padronizados da marca/identidade visual.
- **Modo Livre / Salvar na Galeria:** quando nenhum item da fila está selecionado, você pode ativar o modo de salvar direto na **Galeria de Imagens (`/gallery`)**.

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Zerar a fila de capas do Blog e cenas de Vídeo
1. Acesse **`/graphic-studio`**.
2. Observe o primeiro item já selecionado na **Fila de Imagens Pendentes** (ou clique no item que deseja tratar).
3. Carregue a imagem base (via upload, **Galeria** ou **Busca Wikimedia**).
4. Ajuste recorte, enquadramento e preset visual no Workbench.
5. Clique em **Salvar no destino / Exportar**.
6. A imagem é comprimida para a proporção exata (`16:9` para capa ou `9:16` para cena), gravada automaticamente no Blog/Social e o Estúdio já seleciona a próxima pendência da fila!

### 2. Criar uma arte avulsa para a Galeria ou Anúncios
1. Desmarque o item da fila (ou clique em **Modo Galeria**).
2. Edite a imagem no Workbench.
3. Clique em **Salvar na Galeria**.
4. A arte aparece imediatamente em **`/gallery`** com a tag `studio`, pronta para usar em `/pages` ou `/marketing`.

---

## Conexões com Outros Módulos
- **Blog & CMS (`/blog`):** recebe as capas salvas a partir da fila.
- **Roteiros & Cenas (`/scripts`) e Social Hub (`/social`):** recebem as artes de cada cena de vídeo.
- **Galeria de Imagens (`/gallery`):** fornece imagens existentes para retrabalho e armazena novas artes criadas no modo livre.

---

## Dicas & Erros Comuns
- **Chegou por link direto de uma matéria ou cena (`?focus=...`)?** O Estúdio já foca automaticamente aquele item específico na fila e sincroniza a URL conforme você avança.
- **Imagem pesada demais?** Não se preocupe em comprimir antes: o Estúdio usa `compressDataUrlForAspect` automaticamente antes de enviar ao banco.
