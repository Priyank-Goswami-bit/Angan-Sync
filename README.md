# Angan-Sync

Angan-Sync is a full-stack, offline-first MERN application designed for rural healthcare and logistics auditing.

## Features
- React PWA with Tailwind CSS and IndexedDB-backed offline storage
- WHO-style child nutrition status calculator (SAM, MAM, Healthy)
- JWT-based authentication and bulk sync API
- Midnight audit cron and leakage alert dashboard with Recharts

## Run locally
1. Start MongoDB locally.
2. In the backend folder, install dependencies and start the server:
   - npm install
   - npm run dev
3. In the frontend folder, install dependencies and start the Vite app:
   - npm install
   - npm run dev

## Structure
- backend/: Express server, MongoDB models, auth/sync/audit routes
- frontend/: React PWA, Dexie offline storage, PWA manifest/service worker
