# Minefield Online — Campo Minado com Firebase

`PPC-CC: PUC Poços de Caldas - Ciência da Computação`

`Disciplina: Engenharia de Aplicações Móveis`

`2026 - 2`

## Integrantes

- Rafael Baruc Sementile Alves (Barucson - baruc.cdc@gmail.com)

## Professor

- Will Ricardo Dos Santos Machado

### Executar no Expo Go

Escaneie o QR Code com o app **Expo Go** (Android) ou com a câmera do iPhone:

<img src="docs/img/qrcode-expo-go.png" alt="QR Code Expo Go" width="220"/>

Link direto: `exp://u.expo.dev/3e6db8b2-6dc3-4c1c-b906-1e563c79dba4?channel-name=main&runtime-version=exposdk:58.0.0`

<BR/>
<i>*Os conteúdos a serem entregues são alinhados conforme solicitado pelo(a) professor(a) da disciplina.</i>

## Descrição do projeto

O **Minefield Online** é um aplicativo mobile do jogo **Campo Minado** com persistência remota no
Firebase. Funcionalidades:

- **Autenticação** de usuários (e-mail e senha) com sessão persistente no dispositivo;
- **Cadastro** de usuários com apenas os campos necessários (nome de jogador, e-mail e senha);
- **Modo solo (vs. computador):** o computador esconde as minas e o jogador pontua sempre que vence
  (limpa o tabuleiro). Três dificuldades; a pontuação considera a dificuldade e o tempo;
- **Ranking:** exibe 9 jogadores — os 4 com pontuação imediatamente superior, o jogador autenticado
  e os 4 com pontuação imediatamente inferior (posição, nome e pontuação);
- **Multiplayer por turnos (pontuação extra):** "Duelo de Minas" — dois jogadores dividem o mesmo
  tabuleiro e jogam alternadamente; quem pisar em uma mina perde. Cada usuário pode manter **N
  partidas simultâneas** contra outros usuários, esperando a vez do oponente, com atualização em
  tempo real.

## Ferramentas e tecnologias

- **React Native** + **Expo SDK 58** (execução via **Expo Go**) e **Expo Router** (navegação);
- **JavaScript**;
- **Firebase Authentication** (e-mail/senha) e **Cloud Firestore** (banco NoSQL, transações e
  listeners em tempo real);
- **AsyncStorage** (persistência da sessão);
- **Node.js** (scripts de seed e exportação do banco).

Projeto de banco de dados: [`src/bd`](src/bd/README.md).

# Documentação

<a href="docs/README.md"> Documentação </a>

# Apresentação

<a href="presentation/README.md"> Apresentação </a>

# Código

<a href="src/README.md"> Código Fonte</a>
