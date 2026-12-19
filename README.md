# Sistem Manajemen Konten Pemasaran - Modul 7 Use Case 6

Implementasi server-side (Next.js Route Handlers + PostgreSQL) dan client-side web app untuk Use Case 6 (Penghapusan Data Master Kategori/Label) dengan arsitektur 4-Layer SOA.

- Nama: Rayhan Rafi Arviandy
- NRP: 6026261011
- Modul: Modul 7 (Dashboard, Notifikasi, & Admin Panel) terhubung dengan Modul 6 (Audit Log)
- Demo live: https://tugas-fp-pps.vercel.app

## Struktur Layanan (4-Layer SOA)

| Layer | Service | File | Endpoint |
|---|---|---|---|
| Task Service | `DeleteMasterLabelService` | `src/services/task/delete-master-label.service.ts` | `DELETE /api/v1/admin/master-labels/:labelId` |
| Microservice | `VerifyLabelDeletionService` | `src/services/microservice/verify-label-deletion.service.ts` | `POST /api/v1/validations/label-deletion/:labelId` |
| Entity Service | `LabelService` | `src/services/entity/label.service.ts` | `GET /api/v1/labels`, `GET/DELETE /api/v1/labels/:labelId` |
| Entity Service | `TaskService` | `src/services/entity/task.service.ts` | `GET /api/v1/tasks?labelId=:labelId` |
| Utility Service | `AuthService` | `src/services/utility/auth.service.ts` | `POST /api/v1/auth/verify-admin` |
| Utility Service | `AuditLogService` | `src/services/utility/audit-log.service.ts` | `POST /api/v1/audit-logs`, `GET /api/v1/audit-logs` |

## Menjalankan Lokal

Kebutuhan: Node.js 20.19+ (atau 22 LTS) dan database PostgreSQL.

1. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` dan `AUTH_SECRET`.
2. Instal dependensi dan jalankan seed database:
   ```bash
   npm install
   npm run seed
   ```
3. Jalankan aplikasi:
   ```bash
   npm run dev
   ```
4. Buka `http://localhost:3000`, atau impor `postman/uc6-master-label.postman_collection.json` ke Postman.

## Script

- `npm run dev` - jalankan server development
- `npm run build` - build produksi
- `npm run typecheck` - cek tipe TypeScript
- `npm run seed` - inisialisasi ulang skema dan data awal database
- `npm run test:unit` - unit test token dan orkestrasi service (tanpa DB)
- `npm run test:api` - uji endpoint HTTP (server berjalan dan DB sudah di-seed)
