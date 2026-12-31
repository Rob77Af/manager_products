# 05 — Modelos IA (Free)

**Rota:** `/ai-chat` · **Contexto:** App (Global)

## Para que serve & Quando usar
A tela **Modelos IA (Free)** é um laboratório de chat direto dentro do CMS para testar prompts, comparar respostas entre provedores gratuitos (**NVIDIA NIM** e **OpenRouter**) e validar se as chaves de API de IA configuradas no servidor estão funcionando corretamente.

> **Importante:** este mesmo componente (`AiModelSwitcher`) também é usado **dentro do Blog (`/blog`)** no modo de reescrita de matérias, salvando sua preferência de provedor/modelo no navegador.

---

## Pré-requisitos
- Pelo menos uma chave de provedor configurada nas variáveis de ambiente do servidor (ex.: `NVIDIA_API_KEY` ou `OPENROUTER_API_KEY`). As chaves nunca são expostas ao navegador — toda chamada passa pela rota segura `/api/chat`.

---

## Mapa da Tela

- **Seletor de Provedor:** alterna entre os provedores disponíveis no catálogo (`NVIDIA NIM`, `OpenRouter`, etc.).
- **Seletor de Modelo:** lista os modelos gratuitos pré-cadastrados para o provedor escolhido, além da opção **Modelo customizado (`__custom__`)** caso queira digitar o ID exato de qualquer modelo suportado pelo provedor.
- **Área de Conversa:** histórico de mensagens com botões para **Copiar resposta** e **Limpar conversa**.
- **Campo de Prompt & Controles:**
  - Contador de caracteres (respeitando o limite `MAX_CHARS` do adapter);
  - Botão **Enviar** e botão **Parar** (interrompe geração em andamento).

---

## Passo a Passo (Receitas do Dia a Dia)

### 1. Testar um provedor/modelo gratuito
1. Acesse **`/ai-chat`**.
2. Escolha o **Provedor** (ex.: `NVIDIA NIM`) e o **Modelo** na barra superior.
3. Digite seu prompt e pressione Enter (ou clique em **Enviar**).
4. Se o modelo responder bem, sua escolha já fica salva automaticamente no `localStorage` do navegador.

### 2. Usar um modelo fora da lista padrão
1. No seletor de modelo, escolha a opção de **Modelo customizado**.
2. Digite o identificador exato do modelo (ex.: um slug específico do OpenRouter).
3. Envie uma mensagem de teste para confirmar que o modelo está ativo e gratuito.

### 3. Copiar resultados para outros módulos
1. Passe o mouse ou clique no botão **Copiar** em qualquer resposta da IA.
2. Cole diretamente em `/blog`, `/scripts`, `/roadmap` ou `/pages`.

---

## Conexões com Outros Módulos
- **Blog & CMS (`/blog`):** reutiliza o mesmo motor no modo **Reescrever com IA**, com 4 presets prontos (*Reescrever completa*, *Tom jornalístico*, *Revisar clareza* e *Versão enxuta*).
- **Roadmap & Triagem (`/roadmap`):** usa o mesmo catálogo de provedores gratuitos para classificar etiquetas automaticamente.
- **Logs & Métricas de IA (`/logs#ai-metrics`):** o consumo de tokens e chamadas fica registrado no monitor de provedores do App.

---

## Dicas & Erros Comuns
- **Erro 401/500 ao enviar mensagem:** geralmente indica que a variável de ambiente do provedor escolhido não está configurada ou expirou. Troque para o outro provedor no seletor para continuar trabalhando imediatamente.
- **Modelo lento ou em rate limit:** modelos gratuitos podem sofrer fila em horários de pico. Alterne para outro modelo da lista em 1 clique.
