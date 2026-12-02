# Sistem Manajemen Konten Pemasaran — Modul 7 Use Case 6 (UAS PPS)

Implementasi **Server-Side (Node.js / Next.js Route Handlers + PostgreSQL)** dan **Client-Side (Web App)** untuk **Use Case 6: Penghapusan Data Master Kategori/Label** menggunakan arsitektur **4-Layer SOA**.

- **Nama:** Rayhan Rafi Arviandy
- **NRP:** 6026261011
- **Modul:** Modul 7 (Dashboard, Notifikasi, & Admin Panel) — terintegrasi dengan Modul 6 (Audit Log)

## Arsitektur 4-Layer SOA

| Layer | Service | File | Endpoint |
|---|---|---|---|
| Task Service | `DeleteMasterLabelService` | `src/services/task/delete-master-label.service.ts` | `DELETE /api/v1/admin/master-labels/:labelId` |
| Microservice | `VerifyLabelDeletionService` | `src/services/microservice/verify-label-deletion.service.ts` | `POST /api/v1/validations/label-deletion/:labelId` |
| Entity Service | `LabelService` | `src/services/entity/label.service.ts` | `GET /api/v1/labels`, `GET/DELETE /api/v1/labels/:labelId` |
| Entity Service | `TaskService` | `src/services/entity/task.service.ts` | `GET /api/v1/tasks?labelId=:labelId` |
| Utility Service | `AuthService` | `src/services/utility/auth.service.ts` | `POST /api/v1/auth/verify-admin` |
| Utility Service | `AuditLogService` | `src/services/utility/audit-log.service.ts` | `POST /api/v1/audit-logs` |

## Prasyarat

- **Node.js 20.19+ atau Node.js 22 LTS** (Next.js 16 + Tailwind CSS v4 memerlukan dukungan `require(esm)` pada Node.js 20.19+ / 22 LTS; gunakan `fnm use 22` bila default PATH masih Node 20.12 atau lebih rendah)
- Database PostgreSQL (misalnya Neon PostgreSQL)

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env` dan isi `DATABASE_URL` (Neon PostgreSQL) serta `AUTH_SECRET`.
2. Instal dependensi & inisialisasi data demo:
   ```bash
   npm install
   npm run seed
   ```
3. Jalankan server:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000` untuk antarmuka Web App (client-side), atau impor `postman/uc6-master-label.postman_collection.json` ke Postman.

## Pengujian Otomatis

- Typecheck: `npm run typecheck`
- Unit test offline (tanpa DB): `npm run test:unit`
- Build produksi (membutuhkan Node.js 20.19+ / 22 LTS): `npm run build`
- End-to-end HTTP test (server berjalan + DB sudah di-seed): `npm run test:api`
