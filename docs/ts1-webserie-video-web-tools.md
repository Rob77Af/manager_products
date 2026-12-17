# TS1 Websérie — Pesquisa de Web Tools para Edição de Vídeo

Comparativo focado em produção ágil para a websérie TS1 (episódios 16:9, cortes 9:16 para TikTok/Reels/Shorts, legendas em PT-BR e integração com o estúdio existente do `manager_products`).

## 1. Ferramentas Web Recomendadas

| Ferramenta | Melhor Uso no TS1 | Pontos Fortes | Limitações | Faixa de Preço |
| :--- | :--- | :--- | :--- | :--- |
| **CapCut Web** | Cortes rápidos 9:16, Reels/TikTok, legendas dinâmicas | Auto-captions PT-BR muito precisas, templates de ritmo rápido, keyframes e chroma key no navegador | Marca d'água em alguns recursos Pro; exports 4K/60fps no plano pago | Gratuito / ~US$ 9.99/mês |
| **Descript (Web/App)** | Edição de episódios narrados e entrevistas por texto | Edita vídeo apagando palavras na transcrição (PT-BR), remove pausas/silêncios em 1 clique, Studio Sound (limpeza de voz) | Menos flexível para motion graphics pesados | Gratuito limitado / US$ 16–24/mês |
| **Runway (Gen / Editor Web)** | B-roll generativo, remoção de fundo/objetos, upscaling | Inpainting de vídeo, Green Screen sem chroma, geração de cenas atmosféricas F1/noir | Créditos consomem rápido em renders longos | Gratuito limitado / US$ 12–28/mês |
| **Veed.io** | Legendagem rápida e pacotes sociais multi-formato | Legendas estilizadas, tradução PT-BR/EN automática, gravação de tela + câmera | Plano free limita resolução (720p) e duração | US$ 12–24/mês |
| **Kapwing** | Edição colaborativa em nuvem e redimensionamento | Smart Cut (corta silêncios), resize 16:9 ↔ 9:16 com tracking, trabalho em equipe por link | Exportação sem marca d'água exige Pro | US$ 16/mês |
| **Clipchamp (Web)** | Montagem linear simples e gratuita em 1080p | Sem marca d'água em 1080p no plano gratuito, TTS em PT-BR, leve no navegador | Menos recursos de IA generativa | Gratuito / Microsoft 365 |
| **Remotion + FFmpeg.wasm** | Automação programática integrada ao `manager_products` | Renderiza cenas JSON (`scenesJson` do Video Kit), TTS e legendas `.srt` automaticamente em React + MP4 | Requer CI/worker (já preparado via `render-video.yml`) | Open Source (custo de runner) |

## 2. Stack Recomendada para a TS1 Websérie

1. **Roteiro, Cenas, TTS e Base MP4 Automática:** Continuar gerando `scenesJson`, `subtitlesSrt` e áudio no `Social Hub` / `Video Studio` do `manager_products` (e render via GitHub Actions `render-video.yml`).
2. **Montagem Narrativa / Limpeza de Áudio (Episódios):** **Descript** para cortar episódios por texto e equalizar narração.
3. **Finalização Social 9:16 (TikTok / Shorts):** **CapCut Web** para ritmo, transições secas, legendas PT-BR de alto contraste e exportação 1080×1920.
4. **Cenas Conceituais / B-roll Noir:** **Runway** apenas para inserções curtas (3–5s) quando não houver imagem real ou frame do estúdio gráfico.
