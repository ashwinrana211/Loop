# Release 1: First useful learning session

## Small implementation steps

1. Inspect existing setup, subject/topic creation, conversation scoping, context assembly, and dashboard empty states before extending them.
2. Add validated outline suggestions and atomic, retry-safe confirmation.
3. Add an optional welcome and editable outline with a manual fallback.
4. Open the selected topic conversation with a saved initial lesson request; recover failed replies without duplicating messages.
5. Expose an owner-scoped context preview derived from the existing context builder.
6. Extend existing dashboard cards for accounts with no subjects or no study history.
7. Verify API behavior, PostgreSQL concurrency and migration, frontend build, and desktop/mobile browser flows.

## Behavior

- `/assistant` checks subjects and conversations before deciding whether to send an account to `/get-started`. Existing learning records/conversations keep the normal chat path. A browser-local, user-specific skip preference also bypasses setup.
- `/get-started` accepts a learning goal and an optional starting point. Edith proposes an outline; users can edit subject/topic names, add/remove topics, and select the first topic. One to eight topics are accepted; the generation prompt asks for three to five.
- No learning records are created during outline generation. Manual setup works even if the AI provider is unavailable.
- Confirmation saves the subject, topics, scoped conversation, initial user lesson request, and a request receipt in one database transaction.
- The confirmation request ID and payload are retained in session storage before sending. Following an uncertain failure, editing is locked until that exact submission is recovered. The server scopes receipts to the authenticated user, rejects changed payloads for an existing receipt, and remembers deleted results to prevent accidental resurrection.
- The first reply is generated after confirmation. A failed reply leaves the request saved. Retrying targets its message ID; a conversation row lock prevents parallel requests from generating duplicate replies.
- Topic links use `/assistant?subjectId=…&topicId=…`. Existing conversations must match both IDs. Otherwise creation is deferred until the first message is sent.
- The context panel shows current context, without exposing history through its preview API. It identifies the current focus, progress, teaching preferences, and activity; it explicitly explains that note and assignment contents are not automatically included.
- General chats clearly identify their limited scope: recent messages from that conversation and a shallow subject overview. When one owned subject is clearly relevant, the backend can return a validated, transient subject-chat recommendation. The UI supplies the real subject button, and dismissing it suppresses further recommendations for that open conversation.
- The dashboard uses the existing continue-learning card. Without study history it offers the latest unfinished topic conversation, then an unfinished topic, then topic selection or setup. Empty-account statistics and empty insight sections no longer dominate the page.
- Practice prompts remain conversational. Timed study carries the current subject/topic into the existing study page.

## Database and API

Migration: `8d24b7a916ef`, after `55c633827be6`. Adds only `learning_setups` receipts and their foreign keys; no existing learning rows are rewritten.

Run from `backend` when deploying to another database:

```powershell
.\.venv\Scripts\alembic.exe upgrade head
```

New endpoints (all authenticated):

- `POST /learning-setup/outline`: validate a goal and return a validated outline, without saving learning records.
- `POST /learning-setup`: atomically confirm a user-edited outline; repeat requests return the original IDs.
- `GET /ai/conversations/{id}/context`: owner-scoped preview of current context, excluding recent messages.
- `POST /ai/conversations/{id}/reply`: reply to a specific saved user message, or return the already-saved reply.

`GET /dashboard` now also returns `learning_start`. Provider calls continue through the existing provider abstraction and configured fallback chain.

## Verification

Backend tests use isolated SQLite databases and a fake AI provider:

```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

For PostgreSQL concurrency and migration checks, enable the opt-in tests. They create and clean up uniquely named `loop_test_*` schemas in the configured database; application tables are untouched:

```powershell
$env:LOOP_TEST_POSTGRES='1'
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Frontend:

```powershell
cd frontend
.\node_modules\.bin\tsc.cmd --noEmit --incremental false
.\node_modules\.bin\eslint.cmd src tests
npm.cmd run build
```

The dependency-free browser smoke test requires Node with built-in WebSocket, a Chromium headless executable, and a running frontend. It intercepts API requests to `http://localhost:8000` with fixtures and makes no real account or AI calls:

```powershell
node node_modules/next/dist/bin/next start --port 3100
# In another terminal:
$env:LOOP_CHROMIUM_PATH='C:\path\to\chrome-headless-shell.exe'
node tests/first-session.mjs
```

It checks first-user routing, outline generation failure, editing, confirmation recovery across reload, first-reply retry, context display, study links, dashboard resume, returning users, skip persistence, and manual fallback. Screenshots are written to the OS temporary directory.

## Limits

- Browser checks use a mocked API; backend tests use a fake provider. Real model response quality and live provider latency require a manual walkthrough with configured credentials.
- Skip preferences are per user in the current browser; draft recovery is per user in the current tab. Clearing browser storage clears those preferences/drafts. Server-side receipt protection still applies whenever the same request ID is retained.
- Syllabus import, note/assignment chat integration, streaming, scored quizzes, and mastery tracking remain outside Release 1.
