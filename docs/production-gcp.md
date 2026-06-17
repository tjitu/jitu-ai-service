# AI Service Production: GCP Cloud Run

Target production shape:

- AI service API: GCP Cloud Run
- AI service database: Supabase Postgres
- Assets: Cloudinary
- Worker entrypoint: same container image with `APP_ENTRY=worker`
- AI provider: OpenAI in production. Demo providers are local-only.

## Required Environment

Use `.env.production.example` as the Cloud Run variable checklist.

For the API service:

- `HOST=0.0.0.0`
- `PORT=8080`
- `DATABASE_URL=postgresql://...?schema=jitu_ai&sslmode=require`
- `INTERNAL_API_KEY` must match backend `AI_SERVICE_INTERNAL_API_KEY`
- `AI_PROVIDER=openai`
- `AI_GENERATION_MODE=sync`
- `OPENAI_API_KEY`
- `OPENAI_TEXT_MODEL`
- `OPENAI_REVIEW_MODEL`
- `OPENAI_IMAGE_MODEL`
- `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `REDIS_URL` for BullMQ queue support

## One-time GCP Setup

Create these before running the GitHub workflow:

- Cloud Run service: `jitu-ai-service`
- Artifact Registry Docker repository, for example `jitu`
- GitHub Workload Identity Federation provider
- GitHub deploy service account with Cloud Run Admin, Artifact Registry Writer, Secret Manager Secret Accessor, and Service Account User permissions
- Managed Redis compatible with BullMQ, for example Memorystore or Upstash
- GCP Secret Manager secrets listed below

Required GitHub repository variables:

```text
GCP_PROJECT_ID=your-gcp-project-id
GCP_REGION=asia-southeast2
GCP_WORKLOAD_IDENTITY_PROVIDER=projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github/providers/jitu-ai-service
GCP_SERVICE_ACCOUNT=github-deploy@your-gcp-project-id.iam.gserviceaccount.com
ARTIFACT_REGISTRY_REPOSITORY=jitu
AI_CLOUD_RUN_SERVICE=jitu-ai-service
BACKEND_URL=https://YOUR_BACKEND_CLOUD_RUN_URL
OPENAI_TEXT_MODEL=gpt-4.1-mini
OPENAI_REVIEW_MODEL=gpt-4.1-mini
OPENAI_IMAGE_MODEL=gpt-image-1-mini
OPENAI_TEXT_INPUT_COST_PER_1M=0
OPENAI_TEXT_OUTPUT_COST_PER_1M=0
OPENAI_IMAGE_COST_USD=0
```

Required GCP Secret Manager secrets:

```text
ai-database-url
ai-redis-url
ai-internal-api-key
openai-api-key
cloudinary-cloud-name
cloudinary-api-key
cloudinary-api-secret
```

The value of `ai-internal-api-key` must be exactly the same secret used by the backend as `AI_SERVICE_INTERNAL_API_KEY`.

Production batches must use `AI_PROVIDER=openai`. Do not set `AI_PROVIDER=demo` in production. `AI_GENERATION_MODE=sync` keeps Cloud Run production usable before a dedicated BullMQ worker is deployed. If videos are requested while using OpenAI, generation currently fails fast instead of silently returning demo video placeholders; keep `includeVideos=false` until a production video provider is configured.

## Supabase Database

Use the same Supabase project as the backend if preferred, but keep the AI service tables in a separate Postgres schema.

Run this once in Supabase SQL Editor:

```sql
create schema if not exists jitu_backend;
create schema if not exists jitu_ai;
```

AI service production `DATABASE_URL` should point to the AI schema:

```text
postgresql://USER:PASSWORD@HOST:PORT/postgres?schema=jitu_ai&sslmode=require
```

Use Supabase's direct connection string for Prisma migrations when possible. If the deployment network is IPv4-only and the direct endpoint is unavailable, use Supabase session pooler instead of transaction pooler for Prisma-backed services.

## GitHub Deploy

After variables and secrets are ready, run:

```text
GitHub Actions -> Deploy AI Service to Cloud Run -> Run workflow
```

The workflow builds a Docker image, pushes it to Artifact Registry, runs `pnpm prisma migrate deploy` against Supabase, and deploys the image to Cloud Run.

For a future async worker:

- Deploy the same image with `APP_ENTRY=worker`
- Set `REDIS_URL` to a managed Redis instance
- Use the same `DATABASE_URL` and provider env as the API service
- Change API `AI_GENERATION_MODE` to `queue`

## Build And Deploy API

```bash
gcloud builds submit --tag gcr.io/PROJECT_ID/jitu-ai-service
gcloud run deploy jitu-ai-service \
  --image gcr.io/PROJECT_ID/jitu-ai-service \
  --region asia-southeast2 \
  --platform managed \
  --no-allow-unauthenticated \
  --port 8080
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

Local demo mode can still run generation synchronously from `POST /batches/:id/start`, but production should keep provider settings on OpenAI.
