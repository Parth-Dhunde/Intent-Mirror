# IntentMirror

**See how a message could land before you send it.**

IntentMirror is a full-stack AI communication assistant. It does not start by rewriting your message. It first shows the plausible ways the message could be read, quotes the visible evidence for each reading, and asks you to confirm what you actually meant. Only then does it generate meaning-preserving rewrites and verify them.

The default setup runs entirely offline with a deterministic heuristic engine. Add an LLM provider key for richer language understanding.

This repository contains the **Phase 1 MVP** plus two clearly labelled previews: context comparison and a reader simulator.

---

## Why this exists

Most writing assistants optimize for polished prose. Polishing without a fixed meaning can quietly add claims, promises, requests, or emotions you never intended.

IntentMirror takes a different position:

- **Interpretations are hypotheses, not facts.** Every reading is likelihood-ranked and tied to quoted text.
- **Intent must be confirmed by the sender.** The tool never guesses what you meant before rewriting.
- **Rewrites are independently checked.** A verifier looks for added claims, commitments, emotions, requests, and tone drift.
- **Low-risk messages are not over-analyzed.** If a message is already clear, the tool says so instead of inventing ambiguity.
- **Nothing is stored.** There are no accounts, no database, no analytics, and no server-side history.

---

## What works

| Capability | Status | Notes |
| --- | --- | --- |
| Safety gate | Working | Blocks harassment, threats, coercion, manipulation, and self-harm. |
| Opt-in PII redaction | Working | Emails, URLs, phone numbers, card numbers, SSNs, IBANs, and API keys. |
| Ambiguity risk scoring | Working | Transparent heuristic with a low-risk gate and manual override. |
| Plausible interpretations | Working | 2–5 likelihood-ranked readings with verbatim evidence. |
| Clarifying questions | Working | At most two questions, labelled for sender or recipient. |
| Intent capture | Working | Required before any rewrite is generated. |
| Meaning-preserving rewrites | Working | Direct, warm, and formal styles with word-level diffs. |
| Independent verification | Working | Conservative checks; failures are shown, not hidden. |
| Context comparison | Preview | Compares readings with and without included prior messages. |
| Reader simulator | Preview | Illustrative personas, explicitly not measurements. |
| Persistence / accounts | Out of scope | The Phase 1 product is intentionally stateless. |

---

## Quick start

### Prerequisites

- Python 3.11+
- Node.js 20+
- npm 10+

### 1. Start the backend

From the repository root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
python -m uvicorn app.main:app --reload --port 8000
```

On macOS or Linux, activate with `source .venv/bin/activate`.

The API is now at `http://localhost:8000`. Interactive docs are at `http://localhost:8000/docs`.

No API key is required. The default provider is `mock`, a local heuristic engine.

### 2. Start the frontend

In a second terminal, from the repository root:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`.

The Vite dev server proxies `/api` to `http://localhost:8000`, so CORS is not involved in local development.

### 3. Try the classic example

Click **Try the classic example** in the composer. It loads:

> Fine. Do whatever you want.

with a prior message about moving a launch review. Analyze it, compare the readings, and confirm an intent before generating rewrites.

---

## Configuration

### Backend

Copy `.env.example` to `.env` at the repository root. The backend loads both `backend/.env` and the root `.env`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `INTENTMIRROR_ENVIRONMENT` | `development` | `development`, `test`, or `production`. |
| `INTENTMIRROR_LLM_PROVIDER` | `mock` | `mock`, `openai`, `anthropic`, or `google`. |
| `INTENTMIRROR_LLM_MODEL` | provider default | Override the chat model. |
| `INTENTMIRROR_TEMPERATURE` | `0.2` | Sampling temperature, 0–1. |
| `INTENTMIRROR_OPENAI_API_KEY` | empty | OpenAI key. `OPENAI_API_KEY` also works. |
| `INTENTMIRROR_ANTHROPIC_API_KEY` | empty | Anthropic key. `ANTHROPIC_API_KEY` also works. |
| `INTENTMIRROR_GOOGLE_API_KEY` | empty | Google key. `GOOGLE_API_KEY` also works. |
| `INTENTMIRROR_ALLOW_HEURISTIC_FALLBACK` | `true` | Fall back locally if a provider call fails. |
| `INTENTMIRROR_CORS_ORIGINS` | local Vite origins | Comma-separated allowed origins. |
| `INTENTMIRROR_MAX_REWRITE_ATTEMPTS` | `2` | Verification/regeneration attempts. |

Install the optional Google dependency with `python -m pip install -e ".[google]"`.

To use OpenAI:

```env
INTENTMIRROR_LLM_PROVIDER=openai
INTENTMIRROR_LLM_MODEL=gpt-4.1-mini
INTENTMIRROR_OPENAI_API_KEY=your-key
```

The provider is selected at startup. If a configured provider fails and fallback is enabled, the API uses the local heuristic rather than returning a 5xx.

### Frontend

`frontend/.env` (copy from `frontend/.env.example`):

```env
VITE_API_BASE_URL=/api
```

Use a full URL such as `https://api.example.com/api` when the frontend is deployed separately. The backend CORS origins must include the frontend origin.

---

## API

All endpoints are under `/api`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Status, provider name, phase, and storage mode. |
| `POST` | `/analyze` | Safety, PII report, risk, ambiguity, interpretations, intent options, clarification, context comparison. |
| `POST` | `/simulate` | Persona-based illustrative readings. |
| `POST` | `/rewrite` | Generates rewrites. Requires `confirmed_intent`. |
| `POST` | `/verify` | Verifies an existing rewrite against a confirmed intent. |

### Analyze example

```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Fine. Do whatever you want.",
    "context": [
      {
        "id": "ctx_1",
        "role": "recipient",
        "content": "Can we push the launch review to Monday? I know we agreed on Friday.",
        "include": true
      }
    ],
    "relationship_type": "manager"
  }'
```

An analysis response includes:

```json
{
  "message_used": "Fine. Do whatever you want.",
  "safety": { "flagged": false },
  "risk": { "level": "high", "score": 73, "should_analyze": true },
  "interpretations": [
    {
      "label": "Frustration or disengagement",
      "likelihood": "high",
      "evidence": ["Fine.", "Do whatever you want."]
    }
  ],
  "intent_options": [
    { "label": "I'm frustrated but don't want to argue right now." }
  ],
  "meta": {
    "provider": "heuristic",
    "analysis_skipped": false,
    "disclaimer": "Interpretations are plausible readings, not facts..."
  }
}
```

### Rewrite example

```bash
curl -X POST http://localhost:8000/api/rewrite \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Fine. Do whatever you want.",
    "confirmed_intent": "I am genuinely okay with whatever they decide.",
    "styles": ["direct", "warm", "formal"]
  }'
```

Each result contains the text, a word-level diff, what changed, what stayed the same, attempt count, and an independent verification object.

---

## How the pipeline works

```text
message + included context
        |
        v
safety gate -----> flagged: return policy message, no rewrites
        |
        v
opt-in PII redaction
        |
        v
risk triage --low--> "Looks clear" (manual force available)
        |
        v
ambiguity assessment
        |
        v
plausible interpretations (evidence-checked)
        |
        +--> intent options
        +--> clarification questions
        +--> context comparison (preview)
        |
        v
sender confirms intent
        |
        v
rewrite in direct / warm / formal
        |
        v
independent verifier
        |
        +--> pass: show verified rewrite
        +--> fail: show flags and reasons; retry up to configured limit
```

Key implementation choices:

- **Structured output is strict.** Pydantic models reject unknown fields and enforce length/range constraints.
- **Evidence is validated.** LLM-provided evidence that does not appear in the message triggers a fallback rather than being displayed.
- **The verifier computes `passed` itself.** It does not trust an LLM's summary verdict; it derives the result from independent flags.
- **The safety gate runs before analysis and rewriting.** It is deterministic and does not rely on the model.
- **PII redaction happens before model calls.** The original text remains only in the browser.
- **The low-risk gate is conservative.** Clear, specific messages return a collapsed state instead of invented ambiguity.

Prompts live in `backend/app/prompts.py`. Chains live in `backend/app/chains/`, one file per responsibility.

---

## Privacy and safety

### Privacy

- No database, accounts, analytics, or telemetry.
- Draft, context, confirmed intent, and results live in React state only.
- No `localStorage` or server-side session storage.
- Refreshing the page clears the workspace.
- PII redaction is opt-in and happens before the text is sent to a model. The backend processes the request in memory, does not store it, and the response shows only the redacted `message_used`; your original stays in the browser draft.
- When a real provider is configured, message text is sent to that provider under its data policy. The default heuristic mode makes no network calls beyond the local API.

### Safety

The deterministic gate blocks messages that appear to involve:

- harassment
- threats
- coercion
- manipulation
- self-harm

Flagged messages receive a policy response and no interpretations or rewrites. The app also states that it is not an emergency service.

IntentMirror is not a diagnostic tool, a lie detector, a personality profiler, or a guarantee of how any real person will react. The UI repeats this in the result surfaces, not only in small print.

---

## Tests

### Backend

```powershell
cd backend
python -m pytest
python -m ruff check app tests scripts
```

Current suite: **29 passing tests**.

Coverage includes:

- API validation and all endpoints
- Risk gating and force analysis
- Safety categories
- PII redaction
- Context comparison IDs
- Interpretation evidence validation and fallback
- Verifier flag computation
- Word-level diff reconstruction
- Simulation labelling
- Eval dataset shape

### Frontend

```powershell
cd frontend
npm run typecheck
npm test
npm run build
```

Current suite: **13 passing tests**.

Coverage includes:

- Example loading and analysis flow
- Highlighted evidence ranges
- Low-risk state and forced re-analysis
- Safety-flagged state
- Intent confirmation before rewriting
- Verified rewrite rendering and style switching
- Stale-result handling
- Simulator request wiring
- Accessible tab switching and keyboard navigation

---

## Evaluation seed dataset

`backend/data/eval_seed.jsonl` contains **200 records**:

- 40 seed messages
- 5 context variants per seed
- Workplace: 80, support: 60, personal: 60
- Includes a mix of ambiguous and clear messages, plus safety and PII cases

Each record includes the message, context, relationship type, expected risk band, ambiguity types, notes, and provenance. The dataset is a starting point for a scored evaluation harness; it is not a benchmark and does not contain human-rated reader reactions.

Regenerate it with:

```powershell
cd backend
python scripts/seed_eval_dataset.py
```

The script removes near-duplicate messages and validates the expected count before writing the JSONL file.

---

## Project structure

```text
.
├─ backend/
│  ├─ app/
│  │  ├─ api/routes.py          FastAPI endpoints
│  │  ├─ chains/                One module per analysis/rewrite responsibility
│  │  ├─ llm/wrapper.py         Provider-agnostic LangChain structured output
│  │  ├─ services/              Orchestration, safety, redaction, text utilities
│  │  ├─ config.py              Environment-backed settings
│  │  ├─ prompts.py             All system/human prompts
│  │  ├─ schemas.py             Strict Pydantic API contracts
│  │  └─ main.py                App factory, CORS, service wiring
│  ├─ data/eval_seed.jsonl      200-record seed corpus
│  ├─ scripts/                  Dataset generation
│  └─ tests/                    Pytest suite
├─ frontend/
│  ├─ src/
│  │  ├─ components/            Composer, tabs, cards, states, rewrite UI
│  │  ├─ lib/                   API client, types, formatting, highlighting
│  │  ├─ test/                  Fixtures and setup
│  │  ├─ App.tsx                Workspace orchestration
│  │  └─ index.css              Tailwind layers and design tokens
│  ├─ tailwind.config.js
│  └─ vitest.config.ts
├─ .env.example
└─ README.md
```

---

## Design notes

**Warm, editorial interface.** The UI uses a warm fog background, paper-like surfaces, a serif display face, and one violet accent. The goal is to feel like a careful reading desk rather than a generic chat window.

**Two-column workspace.** The composer and context stay on the left; the analysis views stay on the right. On mobile, the layout stacks and scrolls to results after analysis.

**No confidence theater.** Confidence labels are qualitative (`low`, `medium`, `high`) and always paired with caveats. The verifier exposes each flag rather than a single opaque score.

**Preview labels are visible.** Context comparison and reader simulation are useful, but they are not empirically validated. The UI marks them as previews and uses dashed borders and “Simulated” labels where appropriate.

**Accessibility.** Visible labels, keyboard-operable tabs with roving focus, `aria-live` status announcements, focus rings, switches with `role="switch"`, and reduced-motion support. Color choices target WCAG AA contrast on the paper background.

---

## Known limitations and next steps

- The default heuristic provider is deterministic and deliberately conservative. Real LLM providers produce more nuanced language but need evaluation.
- There is no scored evaluation harness yet. The seed corpus is ready for one.
- Context comparison and reader simulation are previews, not validated models of human perception.
- Confidence is qualitative; calibration against human ratings is future work.
- Heuristics are English-first. Cultural and multilingual nuance is limited.
- No rate limiting, authentication, or production deployment hardening is included.
- No persistence is intentional for Phase 1, but opt-in local history could be added without changing the core pipeline.

**Next steps:** build a scored eval harness on the seed corpus, calibrate confidence against human ratings, add multilingual prompts and evidence checks, run usability testing on the intent-confirmation step, and add opt-in, user-controlled history.
