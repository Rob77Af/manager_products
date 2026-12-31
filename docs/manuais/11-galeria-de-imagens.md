# 11 — Galeria de Imagens

**Rota:** `/gallery` · **Contexto:** Projeto Ativo

## Para que serve & Quando usar
A **Galeria de Imagens** centraliza **todas as imagens já usadas ou cadastradas no projeto ativo** em um único acervo pesquisável. Além de guardar assets próprios, ela agrega automaticamente imagens vindas do Blog, do Social e de Curadoria — permitindo **reutilizar qualquer imagem em 1 clique** como capa de outra matéria, cena de vídeo ou **background da Home do site**.

---

## Mapa da Tela

### Filtros por Origem (`SourceFilter`)
- **Todas (`all`)**: acervo unificado do projeto.
- **Galeria (`gallery`)**: imagens salvas manualmente ou exportadas pelo Estúdio Gráfico.
- **Blog (`blog`)**: capas que já foram usadas em matérias do Blog.
- **Social (`social`)**: artes já aplicadas em cenas/posts do Social Hub.
- **Curadoria (`curation`)**: imagens originadas do fluxo de curadoria.

### Busca & Ações Rápidas
- **Busca:** filtra por nome/rótulo, origem ou tags.
- **Botão `Adicionar Imagem`:** permite cadastrar uma imagem por **Upload de arquivo** (com compressão automática para a proporção escolhida: `16:9`, `9:16`, `1:1`, etc.) ou colando uma **URL externa**, com rótulo e tags.
- **Painel de Background da Página Inicial (`Home Background`):** permite definir (por upload, URL ou escolhendo uma foto da galeria) a imagem de fundo da Home do projeto administrado — ou limpar para voltar ao padrão do site.

### Ações em cada Card da Galeria
- **Copiar URL:** copia o endereço/Data URL da imagem para a área de transferência.
- **Reutilizar em Blog ou Social:** abre o seletor para aplicar aquela imagem diretamente como **Capa de uma Matéria** ou em uma **Cena específica de um Post Social**.
- **Definir como Background da Home:** aplica a imagem direto no fundo da página inicial.
- **Editar no Estúdio Gráfico:** abre a imagem carregada no palco do `/graphic-studio`.
- **Salvar na Galeria** (para itens de Blog/Social): fixa a imagem permanentemente na coleção `gallery`.
- **Excluir** (para itens da coleção `gallery`).

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Subir uma nova imagem para o acervo do projeto
1. Acesse **`/gallery`** e clique em **Adicionar Imagem**.
2. Dê um **Rótulo** claro (ex.: `Hero GP Mônaco`), escolha a **Proporção** (`16:9`, `9:16`, etc.) e informe **Tags** separadas por vírgula.
3. Faça upload do arquivo do computador ou cole uma URL pública.
4. Salve. A imagem passa a aparecer imediatamente no `ImageAssetPicker` de **`/pages`** e **`/marketing`**.

### 2. Reutilizar uma imagem existente em uma matéria ou cena de vídeo
1. Encontre a imagem usando os filtros ou a busca.
2. Clique em **Reutilizar** no card da imagem.
3. Escolha o destino:
   - **Blog:** selecione a matéria desejada;
   - **Social:** selecione o post/roteiro e o número da cena (`Cena 1`, `Cena 2`, ...).
4. Confirme. A imagem é aplicada sem precisar refazer upload.

### 3. Trocar o Background da Home do site
1. No painel superior **Background da Página Inicial**, faça upload de uma imagem, cole uma URL ou clique em **Usar na Home** em qualquer card da galeria.
2. Salve — o site conectado lê a nova imagem automaticamente via `site-config`.

---

## Conexões com Outros Módulos
- **Estúdio Gráfico (`/graphic-studio`):** exporta artes direto para cá e puxa imagens daqui para editar.
- **Páginas & Layout (`/pages`):** o seletor de imagens (`ImageAssetPicker`) lista exatamente os itens desta Galeria.
- **Marketing & Ads (`/marketing`):** usa esta mesma Galeria para escolher as artes dos **Criativos A/B**.

---

## Dicas & Erros Comuns
- **Use tags consistentes** (ex.: `hero`, `ads`, `gp-monaco`, `pilotos`) para achar imagens em segundos dentro do seletor de `/pages` e `/marketing`.
- **Itens vindos de Blog/Social não têm botão Excluir direto na galeria:** eles refletem a imagem vinculada àquela matéria/post; para removê-los, altere a imagem na origem.
