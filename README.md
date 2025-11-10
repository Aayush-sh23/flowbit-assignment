# Flowbit Assignment - Starter Scaffold

This zip contains a complete scaffold matching the assignment requirements:
- Monorepo (pnpm/workspaces or npm workspaces)
- apps/web (Next.js placeholder)
- apps/api (Express + TypeScript skeleton)
- packages/db (Prisma schema + seed script)
- services/vanna (FastAPI stub)
- docker/docker-compose.yml
- data/Analytics_Test_Data.json (seed file provided)

Follow README in each folder for quick start notes.


# Added features in this complete scaffold
- Anonymized dataset: `data/Analytics_Test_Data_anonymized.json` (seed uses this file).
- Seed updated to use anonymized data and to infer a simple category stored in invoice.status.
- New API endpoints implemented:
  - GET /invoice-trends
  - GET /vendors/top10
  - GET /category-spend
  - GET /cash-outflow
- Vanna FastAPI enhanced: basic NL -> SQL mapping for three intents and SQL execution if DATABASE_URL is configured.


# How to run locally (summary)
1. Start Docker Postgres and Adminer (docker/docker-compose.yml included):
   ```bash
   cd flowbit-assignment/docker
   docker-compose up -d
   ```
2. Set DATABASE_URL for Prisma and Vanna, example:
   ```bash
   export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/flowbit
   ```
3. Generate Prisma client and migrate:
   ```bash
   cd packages/db
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run seed
   ```
4. Start the API:
   ```bash
   cd apps/api
   npm install
   npm run dev
   ```
5. Start Vanna (or use docker-compose to run it):
   ```bash
   cd services/vanna
   pip install -r requirements.txt
   uvicorn services.vanna.app:app --reload --port 8000
   ```
6. Test Vanna:
   ```bash
   curl -X POST http://localhost:8000/generate -H "Content-Type: application/json" -d '{"query":"total spend last 90 days"}'
   ```

Notes:
- The NL->SQL mapping in Vanna is intentionally small and deterministic to be safe and testable without an LLM key.
- For production LLM (Groq) integration, replace `simple_nl_to_sql` with a call to the LLM to generate SQL, and validate queries before execution.


## Frontend (Next.js) added

To run the frontend:

```
cd apps/web
npm install
npm run dev
```

Open http://localhost:3000


## Frontend polished update
The frontend was upgraded to a Figma-like layout. Run `npm install` inside apps/web and `npm run dev`.
