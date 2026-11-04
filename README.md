# Chat Backend (PostgreSQL + Firebase Firestore)

A Node.js + TypeScript chat backend that stores **users and chats in PostgreSQL** and **messages, read receipts, and last-seen state in Firebase Firestore**.

Built as the solution to a backend machine task:

- 1:1 chats (plus bonus: group chats, message edit/delete)
- Message send, list, ordering by timestamp
- Per-user read receipts
- Per-user last-seen message tracking
- Strict TypeScript, Zod input validation, structured logging

---

## Tech Stack

| Concern              | Choice                                      |
| -------------------- | ------------------------------------------- |
| Language / runtime   | Node.js 20, TypeScript (strict mode)        |
| HTTP                 | Express 4                                   |
| Relational DB        | PostgreSQL 16 via `pg`                      |
| Document DB          | Firebase Firestore via `firebase-admin`     |
| Validation           | Zod                                         |
| Logging              | Pino + pino-http                            |
| Dev runner           | `tsx`                                       |

---

## Data Model

### PostgreSQL (`src/db/schema.sql`)

- **`users`** — `id (uuid)`, `name`, `email (unique)`, `created_at`
- **`chats`** — `id (uuid)`, `type ('direct' | 'group')`, `name`, `created_by`, `created_at`
- **`chat_members`** — `(chat_id, user_id)` PK, `role ('member' | 'admin')`, `joined_at`

### Firestore

```
chats/{chatId}/messages/{messageId}
  { senderId, text, createdAt, editedAt, deleted }

chats/{chatId}/messages/{messageId}/reads/{userId}
  { readAt }

chats/{chatId}/lastSeen/{userId}
  { messageId, updatedAt }
```

All timestamps are Firestore server-side (`serverTimestamp()`), so clock skew between clients cannot reorder messages.

---

## API

Base URL: `http://localhost:3000`

### Health

- `GET /health` → `{ status: "ok", timestamp }`

### Users (helpers for testing)

- `POST /user` — body `{ name, email }`
- `GET  /user` — list recent users
- `GET  /user/:userId/chats` — **task #6: List User Chats**

### Chat

- `POST /chat/create` — **task #1**
  Body: `{ userAId, userBId }` → `{ chatId, chat }`
  Idempotent: returns the existing 1:1 chat if one already exists.
- `POST /chat/group` — bonus: create group chat
  Body: `{ name, createdBy, memberIds: [uuid, ...] }`
- `GET  /chat/:chatId`

### Messages (Firestore-backed)

- `POST /chat/:chatId/message/send` — **task #2**
  Body: `{ senderId, text }`
- `GET  /chat/:chatId/messages?limit=50&before=<ISO>` — **task #3**
  Returns messages ordered by timestamp ascending. `before` is an optional cursor.
- `POST /chat/:chatId/message/:messageId/read` — **task #4**
  Body: `{ userId }`
- `POST /chat/:chatId/lastseen` — **task #5**
  Body: `{ userId, messageId }`
- `PATCH  /chat/:chatId/message/:messageId` — bonus: edit
  Body: `{ senderId, text }` (only the sender can edit)
- `DELETE /chat/:chatId/message/:messageId` — bonus: soft-delete
  Body: `{ senderId }` (only the sender can delete)

### Response shape

```json
{ "data": { ... } }
```

Errors:

```json
{ "error": { "code": "NOT_FOUND", "message": "Chat xyz not found" } }
```

---

## Setup

### 1. Clone & install

```bash
git clone https://github.com/DevChetan98/chat-backend-firestore.git
cd chat-backend-firestore
npm install
```

### 2. Start PostgreSQL (Docker, optional)

```bash
docker compose up -d
```

Or point `DATABASE_URL` at your own Postgres instance.

### 3. Configure Firebase

1. Create a Firebase project and enable **Firestore (Native mode)**.
2. Project Settings → Service accounts → **Generate new private key**.
3. Save the JSON as `firebase-service-account.json` in the project root (gitignored), OR paste the JSON into `FIREBASE_SERVICE_ACCOUNT_JSON`.

### 4. Environment

```bash
cp .env.example .env
# Edit .env with your DATABASE_URL and Firebase config
```

### 5. Run migrations

```bash
npm run migrate
```

### 6. Start the server

```bash
npm run dev     # tsx watch
# or
npm run build && npm start
```

Server listens on `http://localhost:${PORT:-3000}`.

---

## Example cURL flow

```bash
# 1. Create two users
A=$(curl -s -X POST localhost:3000/user -H 'Content-Type: application/json' \
  -d '{"name":"Alice","email":"alice@example.com"}' | jq -r .data.id)
B=$(curl -s -X POST localhost:3000/user -H 'Content-Type: application/json' \
  -d '{"name":"Bob","email":"bob@example.com"}' | jq -r .data.id)

# 2. Create (or get) their 1:1 chat
CHAT=$(curl -s -X POST localhost:3000/chat/create -H 'Content-Type: application/json' \
  -d "{\"userAId\":\"$A\",\"userBId\":\"$B\"}" | jq -r .data.chatId)

# 3. Alice sends a message
MSG=$(curl -s -X POST localhost:3000/chat/$CHAT/message/send \
  -H 'Content-Type: application/json' \
  -d "{\"senderId\":\"$A\",\"text\":\"Hey Bob!\"}" | jq -r .data.id)

# 4. List messages
curl -s "localhost:3000/chat/$CHAT/messages?limit=50" | jq

# 5. Bob marks it read + updates last-seen
curl -s -X POST localhost:3000/chat/$CHAT/message/$MSG/read \
  -H 'Content-Type: application/json' -d "{\"userId\":\"$B\"}"

curl -s -X POST localhost:3000/chat/$CHAT/lastseen \
  -H 'Content-Type: application/json' -d "{\"userId\":\"$B\",\"messageId\":\"$MSG\"}"

# 6. Bob lists his chats
curl -s localhost:3000/user/$B/chats | jq
```

---

## Project structure

```
src/
  app.ts                    # Express app wiring
  server.ts                 # HTTP bootstrap
  config/
    env.ts                  # env var loader (dotenv)
    db.ts                   # pg pool + withTransaction helper
    firebase.ts             # firebase-admin init + collection constants
  db/
    schema.sql              # relational schema
    migrate.ts              # simple migration runner
  middleware/
    validate.ts             # Zod request validator
    errorHandler.ts         # central error + 404
  modules/
    user/                   # users + list-user-chats
    chat/                   # create/get chat, group chat
    message/                # Firestore-backed messages, reads, last-seen
  utils/
    asyncHandler.ts
    errors.ts               # AppError, NotFoundError, ...
    logger.ts
```

---

## Design notes

- **Why split SQL + Firestore?** Users and chat membership are relational and small; messages are append-heavy and benefit from Firestore's write throughput and subcollection model.
- **Idempotent `/chat/create`**: looking up an existing direct chat before inserting prevents duplicate chats between the same two users.
- **Server timestamps**: `admin.firestore.FieldValue.serverTimestamp()` keeps ordering correct regardless of client clocks.
- **Soft deletes**: deleted messages keep their doc so read receipts and last-seen references remain intact.
- **Membership check before write**: every send/read/lastseen validates the user is a member of the chat, not just that the IDs are valid UUIDs.

---

## Author

Chetan Pawar — [github.com/DevChetan98](https://github.com/DevChetan98)
