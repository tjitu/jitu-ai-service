# JITU AI Service

Internal NestJS service for generating JITUPTN Tryout question drafts, assets, prompt logs, and usage records.

## Demo Mode

Demo mode uses mock providers and does not require real AI API keys.

```bash
cp .env.example .env
docker compose up -d postgres redis
pnpm install
pnpm prisma:migrate
pnpm start:dev
```

Required demo env values:

```env
HOST=127.0.0.1
AI_PROVIDER=mock
MOCK_ASSET_MODE=placeholder
INTERNAL_API_KEY=dev-internal-ai-key
```

When `AI_PROVIDER=mock`:

- `POST /batches` and `POST /batches/:id/start` work end-to-end without OpenAI or external video keys.
- `MockQuestionProvider` creates realistic Indonesian UTBK/Tryout-style drafts.
- `MockQuestionReviewProvider` automatically reviews each draft, writes QC notes, records review usage, and approves valid drafts for direct publish.
- `MockImageProvider` and `MockVideoProvider` return stable placeholder asset URLs.
- `ProviderUsage` and `PromptLog` records are still created with fake but realistic values.
- The main frontend admin AI Generator page displays a mock/demo badge using `/health/ready` through the main backend.

## API

Health endpoints are public:

- `GET /health`
- `GET /health/ready`

All other endpoints require:

```http
x-internal-api-key: dev-internal-ai-key
```

Swagger is available at `/docs` when `SWAGGER_ENABLED` is not `false`.

## Worker

The service includes a worker entrypoint for queued non-mock generation:

```bash
pnpm start:worker:dev
```

In mock mode, `POST /batches/:id/start` runs the generation pipeline synchronously to keep local demos simple and reliable.
