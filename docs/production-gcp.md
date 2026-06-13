# AI Service Production: GCP Cloud Run

Target production shape:

- AI service API: GCP Cloud Run
- AI service database: Supabase Postgres
- Assets: Cloudinary
- Worker entrypoint: same container image with `APP_ENTRY=worker`
- OpenAI providers: skipped for now; use `AI_PROVIDER=demo` until enabled.

## Required Environment

Use `.env.production.example` as the Cloud Run variable checklist.

For the API service:

- `HOST=0.0.0.0`
- `PORT=3010`
- `DATABASE_URL=postgresql://...sslmode=require`
- `INTERNAL_API_KEY` must match backend `AI_SERVICE_INTERNAL_API_KEY`
- `AI_PROVIDER=demo`
- `DEMO_ASSET_MODE=placeholder`
- `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

For a future async worker:

- Deploy the same image with `APP_ENTRY=worker`
- Set `REDIS_URL` to a managed Redis instance
- Use the same `DATABASE_URL` and provider env as the API service

## Build And Deploy API

```bash
gcloud builds submit --tag gcr.io/PROJECT_ID/jitu-ai-service
gcloud run deploy jitu-ai-service \
  --image gcr.io/PROJECT_ID/jitu-ai-service \
  --region asia-southeast2 \
  --platform managed \
  --no-allow-unauthenticated \
  --port 3010
```

The backend authenticates to this service with `x-internal-api-key`. If Cloud Run IAM is enabled, also give the backend service account permission to invoke the AI service.

## Database Migration

```bash
DATABASE_URL="postgresql://..." pnpm prisma migrate deploy
```

## Worker Deployment

For async queue processing later:

```bash
gcloud run jobs create jitu-ai-worker \
  --image gcr.io/PROJECT_ID/jitu-ai-service \
  --region asia-southeast2 \
  --set-env-vars APP_ENTRY=worker
```

Demo mode currently runs generation synchronously from `POST /batches/:id/start`, so the worker is optional for local/demo mode.
