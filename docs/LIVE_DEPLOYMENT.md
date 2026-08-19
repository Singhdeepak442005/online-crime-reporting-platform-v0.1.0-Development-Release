# Live Deployment — Connected Architecture

This release is prepared so the Citizen frontend and Police frontend use the same public FastAPI backend URL.

## Local ports

- Citizen frontend: http://localhost:5173
- Police frontend: http://localhost:5174
- FastAPI: http://localhost:8000
- Swagger: http://localhost:8000/docs
- MinIO console: http://localhost:9001

## Local startup

```bash
cp .env.example .env
docker compose up --build
```

## Production architecture

```text
Citizen Netlify ─┐
                 ├──> Public FastAPI Backend ──> PostgreSQL
Police Netlify ──┘                         ├──> Redis
                                           └──> S3-compatible storage
```

Deploy the `backend/` service to a Docker-capable backend host and provide managed PostgreSQL, Redis and S3-compatible storage.

Then set these backend variables:

```text
DATABASE_URL
REDIS_URL
S3_ENDPOINT
S3_ACCESS_KEY
S3_SECRET_KEY
S3_BUCKET
JWT_SECRET
CORS_ORIGINS
```

For the Citizen Netlify site set:

```text
VITE_API_URL=https://YOUR-BACKEND-DOMAIN
```

For the Police Netlify site set the same:

```text
VITE_API_URL=https://YOUR-BACKEND-DOMAIN
```

Redeploy both frontends after changing environment variables.

## Important

The repository cannot create or access your cloud-provider account, so the final public backend domain and database/storage credentials must be supplied by the account owner. Do not put those credentials in GitHub.

## Verification

1. Open `https://YOUR-BACKEND-DOMAIN/api/health`.
2. Open `https://YOUR-BACKEND-DOMAIN/docs`.
3. Register a citizen account.
4. Create a complaint.
5. Open Police Portal and login with a police account.
6. Refresh the Police dashboard and confirm the complaint appears.
7. Verify CORS and evidence storage before submission.
