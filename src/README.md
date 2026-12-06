# Código-fonte — Minefield Online

Aplicativo mobile em **React Native + Expo (SDK 58)** com **Firebase** (Authentication + Cloud Firestore).

## Como executar

```bash
cd src
npm install
npx expo start        # escaneie o QR Code com o app Expo Go
```

Scripts auxiliares:

```bash
npm run seed          # cria 16 jogadores de exemplo no ranking
npm run export-db     # exporta as coleções do Firestore para bd/export/
```

## Arquitetura

```
src/
├── app/                    # Telas (rotas do Expo Router — roteamento por arquivos)
│   ├── _layout.js          # Navegação (Stack) + proteção de rotas por autenticação
│   ├── login.js            # Tela de autenticação
│   ├── register.js         # Tela de cadastro
│   ├── index.js            # Menu principal com estatísticas do jogador
│   ├── solo.js             # Jogo single-player (vs. computador)
│   ├── ranking.js          # Ranking (4 acima, jogador, 4 abaixo)
│   └── matches/
│       ├── index.js        # Lobby multiplayer (criar / entrar / minhas partidas)
│       └── [id].js         # Partida multiplayer em tempo real
├── components/             # Componentes visuais reutilizáveis
│   ├── Board.js            # Tabuleiro (usado no solo e no multiplayer)
│   ├── ui.js               # Screen, Button, Field, Card, ErrorText
│   └── theme.js            # Cores
├── context/
│   └── AuthContext.js      # Estado global do usuário logado (Auth + perfil)
├── services/               # Camada de acesso ao Firebase
│   ├── authService.js      # Cadastro, login, logout
│   ├── userService.js      # Coleção users
│   ├── soloService.js      # Coleção soloGames + pontuação
│   ├── rankingService.js   # Consulta do ranking em janela
│   └── matchService.js     # Coleção matches (transações e tempo real)
├── game/
│   └── minesweeper.js      # Regras do Campo Minado (lógica pura, sem UI)
├── config/
│   ├── firebaseConfig.js   # Credenciais públicas do projeto Firebase
│   └── firebase.js         # Inicialização do App, Auth (persistente) e Firestore
├── scripts/                # seed.mjs e export-db.mjs (Node)
└── bd/                     # Projeto de banco de dados + exportação + regras
```

Camadas: **Telas (app/)** → **Contexto/Componentes** → **Serviços (services/)** → **Firebase**.
A lógica do jogo (`game/`) não depende de React nem do Firebase, e é reutilizada tanto pelo modo
solo (no cliente) quanto pelo multiplayer (dentro das transações do Firestore).

## Regras do jogo

- **Solo:** o computador esconde as minas (o 1º toque é sempre seguro). Revele todas as células
  seguras para vencer. Pontos = base da dificuldade (100/250/500) + bônus de tempo.
  Toque revela, toque longo (ou modo bandeira) marca 🚩.
- **Duelo multiplayer:** tabuleiro 9×9 com 14 minas, compartilhado. Cada jogador revela uma célula
  por turno; quem pisar em uma mina perde. Se todas as células seguras forem reveladas, vence quem
  revelou mais. Vitória = 150 pts, empate = 40 pts. É possível ter várias partidas simultâneas.

## Histórico de versões

### [1.0.0] - 06/12/26
#### Adicionado
- Autenticação, cadastro, Campo Minado solo, ranking em janela, duelos multiplayer por turnos.
