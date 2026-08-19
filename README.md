# Saberes Indígenas CMS

Full-stack CMS for podcasts, album posts, team members and documents.

## Stack

- Express (host) + **tRPC-only API** + Vite/React
- MySQL (Drizzle ORM)
- MinIO / S3-compatible storage (browser uploads via presigned URLs)
- JWT cookie sessions (`auth.login` / `auth.logout` / `auth.me`)

## Local setup

```bash
cp .env.sample .env
pnpm install
pnpm docker:dev:up
pnpm db:push
pnpm db:seed
pnpm dev
```

Admin login (after seed): `admin` / `admin`

App: http://localhost:3000  
MinIO console: http://localhost:9001 (`minio` / `minio123`)
