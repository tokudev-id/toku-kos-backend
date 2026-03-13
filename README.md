# TokuKos Backend API

Backend service untuk platform **TokuKos Management** (SaaS manajemen kos/properti) berbasis NestJS + PostgreSQL.

## Ringkasan

Backend ini menyediakan API untuk:
- autentikasi Owner dan Resident
- manajemen properti, kamar, penghuni, dan kontrak
- penagihan (invoice), pembayaran, dan pengeluaran
- dashboard KPI dan laporan keuangan
- keluhan/perawatan
- inventaris kamar
- pengaturan owner
- integrasi WhatsApp blast

Semua endpoint API berjalan dengan versi URI `v1` (contoh: `http://localhost:3000/v1/...`).

## Tech Stack

- NestJS 11
- TypeORM 0.3
- PostgreSQL 15
- JWT Authentication
- Swagger (OpenAPI)
- Joi config validation

## Modul Utama

- `auth`
- `dashboard`
- `properties`
- `rooms`
- `residents`
- `finance`
- `maintenance`
- `inventaris`
- `laporan`
- `pengaturan`
- `integrations` (WhatsApp)
- `saas`

## Prasyarat

- Node.js 20+
- npm 10+
- PostgreSQL 15+ (atau via Docker Compose)

## Setup Lokal

### 1) Install dependency

```bash
npm install
```

### 2) Jalankan PostgreSQL (opsional via Docker)

```bash
docker compose up -d
```

Konfigurasi default pada `docker-compose.yml`:
- host: `localhost`
- port: `5432`
- user: `postgres`
- password: `secret`
- database: `tokukos_db`

### 3) Konfigurasi environment

Project ini sudah memiliki file `.env`. Pastikan minimal variabel berikut terisi benar:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=secret
DB_DATABASE=tokukos_db
JWT_SECRET=replace-with-secure-secret
JWT_EXPIRES_IN=1d
PORT=3000

# Optional (untuk fitur WhatsApp)
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
```

### 4) Jalankan migrasi database

```bash
npm run migration:run
```

### 5) (Opsional) Seed data awal

```bash
npm run seed
```

### 6) Jalankan server

```bash
# development
npm run start:dev

# production build + run
npm run build
npm run start:prod
```

Server default: `http://localhost:3000`

## API Documentation

Swagger UI tersedia di:

- `http://localhost:3000/api/docs`

Dengan API versioning URI, endpoint bisnis akan berada di prefix:

- `http://localhost:3000/v1`

## Scripts Penting

- `npm run start:dev` — jalankan API mode development
- `npm run build` — compile ke folder `dist`
- `npm run test` — unit test
- `npm run test:e2e` — end-to-end test
- `npm run migration:generate -- src/database/migrations/<Name>` — generate migration baru
- `npm run migration:run` — apply migration
- `npm run migration:revert` — rollback migration terakhir

## Catatan Arsitektur

- ORM diset `autoLoadEntities: true`
- `synchronize: false` (schema dikelola via migration)
- multitenancy level aplikasi memakai isolasi data berbasis `owner_id`

## Integrasi Frontend

Frontend default mengakses backend ke:

- `http://localhost:3000/v1`

Pastikan backend aktif sebelum menjalankan frontend.