# Projeto de Banco de Dados — Cloud Firestore

Banco NoSQL orientado a documentos (Firebase Cloud Firestore, projeto `minefield-online`).
A autenticação é feita pelo **Firebase Authentication** (e-mail/senha); o `uid` gerado pelo
Auth é usado como id do documento do usuário.

Arquivos desta pasta:

| Arquivo | Conteúdo |
|---|---|
| `firestore.rules` | Regras de segurança publicadas no Firestore |
| `export/users.json` | Exportação da coleção `users` |
| `export/soloGames.json` | Exportação da coleção `soloGames` |
| `export/matches.json` | Exportação da coleção `matches` |

> A exportação é gerada com `npm run export-db` (script `scripts/export-db.mjs`).
> (A exportação nativa do console — Importar/Exportar — exige o plano pago Blaze e um bucket do Cloud Storage.)

## Diagrama

```mermaid
erDiagram
    USERS ||--o{ SOLOGAMES : "joga (userId)"
    USERS }o--o{ MATCHES : "participa (players[])"

    USERS {
        string uid PK "id do doc = uid do Auth"
        string name
        number score "pontuação acumulada (ranking)"
        number wins
        number losses
        number draws
        number gamesPlayed
        timestamp createdAt
    }
    SOLOGAMES {
        string id PK
        string userId FK
        string difficulty "easy | medium | hard"
        boolean won
        number seconds
        number points
        timestamp createdAt
    }
    MATCHES {
        string id PK
        string createdBy FK
        array players "[uid1, uid2]"
        map playerNames "uid -> nome"
        string status "waiting | playing | finished"
        number rows
        number cols
        number mineCount
        array mines "índices das minas (null até o 1º lance)"
        array owners "uid que revelou cada célula ou null"
        map counts "uid -> células reveladas"
        string turn "uid do jogador da vez"
        number moves
        map lastMove "{by, idx}"
        string winner "uid | draw"
        string endReason "mine | cleared | forfeit"
        number explodedAt
        map rewards "uid -> pontos"
        map claimed "uid -> true"
        timestamp createdAt
        timestamp updatedAt
    }
```

## Coleções

### `users/{uid}`
Perfil e estatísticas. Lido por todos os usuários logados (ranking) e escrito apenas pelo dono.

### `soloGames/{id}`
Histórico das partidas solo. Gravado junto com o incremento de `users.score` em um *batch* atômico.

### `matches/{id}`
Estado completo de um duelo multiplayer. Cada lance é aplicado em uma **transação**
(`runTransaction`), que valida se é a vez do jogador. Os dois clientes recebem as mudanças em
tempo real (`onSnapshot`). Ao final, cada jogador resgata a própria recompensa (`claimed`),
atualizando somente o próprio documento em `users`.

## Consultas utilizadas

| Tela | Consulta |
|---|---|
| Ranking | `users` ordenado por `score desc`; cursores `endBefore(eu)` + `limitToLast` (acima) e `startAfter(eu)` + `limit` (abaixo); posição via `count()` |
| Lobby — minhas partidas | `matches where players array-contains uid` |
| Lobby — duelos abertos | `matches where status == 'waiting'` |

Nenhuma consulta exige índice composto.
