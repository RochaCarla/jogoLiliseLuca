# PIXEL KOMBAT — Elise vs Luca 🥊

Jogo de luta 2D em pixel art para navegador, estilo arcade anos 90, com dois
personagens muito especiais. Sem sangue: os golpes soltam estrelinhas e quem
perde fica sentado, tonto e cercado de estrelas. 😵‍💫⭐

**Jogue:** abra o `index.html` com dois cliques — não precisa instalar nada.

## Modos de jogo

| Modo | Descrição |
|---|---|
| 1 jogador vs CPU | Escolha Elise ou Luca; a CPU fica com o outro |
| 2 jogadores | No mesmo teclado, um de cada lado |
| Demo | CPU vs CPU, só para assistir |

Partidas em melhor de 3 rounds, 60 segundos por round. Os cenários alternam
entre o **Festival da Cidade** (noite, grafites e luzinhas) e a **Esplanada**
(fim de tarde, bandeira tremulando).

## Controles

| Ação | Jogador 1 | Jogador 2 |
|---|---|---|
| Mover | A / D | ← / → |
| Pular | W | ↑ |
| Defender | S (segure) | ↓ (segure) |
| Soco | F | K (ou J) |
| Chute | G | L |
| **Especial** | H | **Ç** |

> Em teclados sem Ç (americano), use a tecla `;` — é a mesma posição física.
> Digitar `ç` por software também funciona.

**Geral:** `ENTER` confirma · `M` liga/desliga o som · `P` pausa · `ESC` volta ao título.

## Golpes especiais

- **Elise — Onda Sonora 🎸:** um acorde de guitarra vira projétil. Mais forte,
  um pouco mais lenta.
- **Luca — Turbo Dash ⚡:** atravessa a tela em disparada deixando rastro.
  Mais rápido e escorregadio.

Defender segurando para baixo reduz o dano a quase nada. O especial tem
recarga de ~3 segundos (a barrinha rosa embaixo da vida mostra quando está
pronto).

## Personalizar

Tudo em um lugar só, no topo do [game.js](game.js) (objeto `CONFIG`):

- `names` — os nomes mostrados no jogo
- `roundTime` — duração do round em segundos
- `winsNeeded` — rounds para vencer a partida
- `keys` — mapeamento completo das teclas dos dois jogadores
  (a legenda na tela se atualiza sozinha)

## Como foi feito

HTML5 Canvas + JavaScript puro, sem dependências. Os sprites são desenhados
pixel a pixel em código (`sprites.js`), os sons e a música chiptune são
sintetizados em tempo real com WebAudio (`audio.js`).

Feito com carinho (e Claude Code). 💛
