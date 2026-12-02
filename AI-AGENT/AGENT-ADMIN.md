# AGENT ADMIN PLAYBOOK

Dokumen ini adalah onboarding cepat untuk AI Agent admin (Angular + API admin) agar bisa kerja aman, cepat, dan konsisten.

## 1) Tujuan

- Mempercepat delivery dashboard admin untuk monitoring data membership.
- Menjaga sinkronisasi kerja antara AI Agent dan Developer.
- Menghindari perubahan yang memecah flow bisnis existing.

## 2) Ringkasan Arsitektur

- Path frontend admin: `admin/`
- Framework frontend: Angular 18, standalone components (tanpa NgModule); `provideZoneChangeDetection` + `withComponentInputBinding()`
- Port dev: `4310` (`admin/angular.json` → `serve.options.port`); jalankan `npm start` (`ng serve`)
- Routing: `HashLocationStrategy` di `app.config.ts`, dan route memakai `component:` langsung — **tidak** pakai `loadChildren`
- Backend API: Node.js Express di `server/` (port dev `3200`), base endpoint `/api/admin/*`
- Base URL API: `src/environments/environment.development.ts` → `http://localhost:3200/api` (dipakai `ng serve` lewat `fileReplacements`); `environment.ts` → production
- Auth: JWT Bearer dari `POST /api/admin/auth/login` (tabel `users`), disimpan `AuthSessionService` di `localStorage` (`admin_token`, `admin_user`), header diinject `core/interceptors/auth-token.interceptor.ts`
- Lapisan API: **tidak ada service per fitur** — page memanggil `HttpClient` langsung dengan `<any>`; satu-satunya service adalah `AuthSessionService`
- UI Library: `@ng-bootstrap/ng-bootstrap` v17 + Bootstrap 5.3.8
- Bootstrap CSS + `bootstrap.bundle.min.js` + `bootstrap-icons` dimuat dari **CDN** di `src/index.html`; entri `node_modules/bootstrap/...` di `angular.json` hanya dipakai konfigurasi test (Karma)

### Cara Pakai ng-bootstrap (Standalone)

Karena app Angular admin pakai standalone components, import langsung komponen ng-bootstrap yang dibutuhkan per komponen:

```ts
import { NgbPaginationModule, NgbDatepickerModule } from '@ng-bootstrap/ng-bootstrap';

@Component({
  standalone: true,
  imports: [NgbPaginationModule, NgbDatepickerModule, FormsModule],
  ...
})
export class MembersListPage { }
```

Komponen ng-bootstrap yang **benar-benar dipakai** di admin saat ini:

| Komponen | Import | Dipakai di |
|---|---|---|
| Pagination | `NgbPaginationModule` | `members-list`, `redemptions-list`, `transactions-list`, `points-list`, `vouchers-list`, `promos-list`, `igourmete`, `igourmete-batch`, `epicpos`, `epicpos-batch` |
| Datepicker | `NgbDatepickerModule` + `NgbDateStruct` | `transactions-list`, `points-list`, `redemptions-list`, `vouchers-list`, `voucher-detail`, `promos-list`, `promo-detail`, `reports` |

> **Catatan:** Modal, alert, dropdown, dan badge **tidak** memakai ng-bootstrap — memakai CSS Bootstrap langsung (`badge bg-primary`, `alert alert-danger`, dsb.) dengan `*ngIf`/`*ngFor`. `bootstrap.bundle.min.js` **sudah** dimuat dari CDN di `src/index.html` (tersedia untuk komponen Bootstrap murni); interaksi yang punya padanan Angular tetap pakai ng-bootstrap. Jangan menambahkan salinan bootstrap ke `angular.json` scripts.

## 3) Scope Fitur Admin

Fitur yang **sudah ada di kode** (urutan mengikuti menu `core/layout/admin-shell.component.html`):

| Menu / Route | Folder halaman | Status | Tabel utama |
|---|---|---|---|
| `/login` | `features/auth/login` | Login admin (email + password), simpan token + user | `users`, `users_logs` |
| `/members`, `/members/:id` | `features/members/list`, `detail` | List + search + filter tier + pagination; detail berisi profil, balance point, history point, transaction history, voucher history | `members`, `tier`, `points`, `transaction`, `members_voucher` |
| `/redemptions`, `/redemptions/:id` | `features/redemptions/*` | List + detail redeem point lintas merchant | `transaction`, `points`, `members` |
| `/tiers` | `features/tiers/list` | **Read-only** daftar tier (belum ada CRUD) | `tier` |
| `/transactions`, `/transactions/:id` | `features/transactions/*` | Ledger transaksi POS + filter rentang **billDate** (default kemarin s/d hari ini, data baru dimuat setelah klik **Filter**), search, dan dropdown **Select Outlet** (dari `GET /api/admin/transactions/outlets`) / detail. API hanya mengembalikan transaksi yang punya member (`memberId` NULL/`''`/`'0'` disembunyikan) dan **tidak** lagi membaca tabel `points` (detail menampilkan Redeem & Status, bukan point entry) | `transaction`, `members`, `merchant` |
| `/point`, `/point/:id` | `features/points/*` | Buku besar point, filter type/archived/tanggal, summary + detail baris | `points` |
| `/vouchers`, `/vouchers/:id` | `features/vouchers/*` | CRUD voucher, atur scope merchant, upload gambar | `voucher`, `voucher_merchant` |
| `/promos`, `/promos/:id` | `features/promos/*` | CRUD promo, atur scope merchant, upload gambar | `promo`, `promo_merchant` |
| `/users`, `/users/:id` | `features/users/*` | CRUD admin user + generate/revoke token POS; detail menampilkan login history (30 log terbaru dari `users_logs`) | `users`, `users_token`, `merchant`, `users_logs` |
| `/reports` | `features/reports` | 4 report EJS: `members`, `transactions-daily`, `members-logs`, `users-logs` (format HTML/JSON) | `members`, `transaction`, `members_logs`, `users_logs` |
| `/igourmete`, `/igourmete/:batchId` | `features/igourmete/*` | Upload DBF, list batch, staging rows + severity, commit ke `transaction` + auto-create `members` | `dbf_import_batch`, `dbf_igourmete_daily`, `transaction`, `members` |
| `/epicpos`, `/epicpos/:batchId` | `features/epicpos/*` | List batch push EpixPOS, staging rows + severity + raw payload, commit/delete batch (`STAGED`) ke `transaction` (`syncType = 'EpixPOS'`) | `epicpos_sync_batch`, `epicpos_check_daily`, `transaction` |

Catatan scope:

- **Dashboard KPI agregat belum ada.** Jangan mengasumsikan endpoint `/api/admin/dashboard` — belum ada di backend maupun frontend.
- **Tier masih read-only** (backend juga hanya menyediakan `GET /api/admin/tiers`).
- **Soft delete**: `DELETE` voucher/promo/user hanya men-set `presence = 0`, bukan hapus fisik.
- **Token POS** (`users_token`) yang di-generate berformat `pos_live_<64 hex>` dan dipakai sistem POS untuk endpoint V1.
- Semua teks UI memakai bahasa Inggris (lihat bagian 14).

## 4) Referensi Skema Database (Ringkasan)

Sumber kebenaran lengkap: `server/AI-agent/table.sql` (DDL + seed). Tabel yang diakses admin:

| Tabel | Fungsi | Field kunci |
|---|---|---|
| `users` | Akun admin/staff | id, name, email, password_hash, presence |
| `users_token` | Token POS per merchant | userId, merchantId, token (`pos_live_*`) |
| `users_logs` | Log login admin | userId, note, success, inputDate |
| `members` | Data customer/anggota | id, tierId, phone, name, email, status, verified, activated, presence |
| `members_code` | QR/redeem code member | id, memberId, redeemCode, expDateTime, presence |
| `members_voucher` | Voucher milik member | memberId, voucherId, barcode, amount, expiredDate, used, usedDate, usedMarchantId |
| `tier` | Master level keanggotaan | id, name, percentOfCashBack, accumulationAmount, minAmount, maxPercentOfBill, expDate, status |
| `merchant` | Data merchant/outlet | id, name, startDate, expDate, status, presence |
| `transaction` | Transaksi dari POS | id, memberId (**VARCHAR**), merchantId, bill, totalAmount, totalRedeem, redeemCode, approvalCode, billDate, syncType, archived |
| `points` | Buku besar point | id, transactionId, memberId, merchantId, tierId, pointIn, pointOut, transactionDate, archived, presence |
| `voucher` | Master voucher | id, name, img, description, pointsRequired, pointsAmount, startDate, endDate, quota, presence |
| `voucher_merchant` | Scope merchant per voucher | voucherId, marchantId (ejaan historis), quota |
| `promo` | Master promo | id, name, img, description, birthdayMember, birthdayAfter, birthdayBefore, startDate, endDate, presence |
| `promo_merchant` | Scope merchant per promo | promoId, marchantId |
| `dbf_import_batch`, `dbf_igourmete_daily` | Staging import DBF POS | lihat `server/AI-agent/igourmate-dbf-staging.sql` |
| `epicpos_sync_batch`, `epicpos_check_daily` | Staging push check EpixPOS (epicExport) | lihat `server/AI-agent/membership-master-table.sql` / `server/AI-agent/epicpos-sync.md` |

Kolom `presence = 1` = data aktif/tidak dihapus (soft delete pattern).
Kolom `status = 1` = aktif.
Kolom `archived = 0` = belum diarsipkan (dipakai untuk kalkulasi saldo point aktif).

Pengecualian tipe yang sering menimbulkan bug: `members.id` bertipe **`VARCHAR(50)`** berisi kode 20 digit (`0000` + tahun + 12 digit, bukan AUTO_INCREMENT). Semua kolom yang menyimpan id member mengikuti `VARCHAR(50)`: `transaction.memberId`, `points.memberId`, `members_code.memberId`, `members_voucher.memberId`, `members_logs.userId`. Jangan `parseInt`/cast ke number (leading zero hilang & index tidak terpakai); bandingkan sebagai string.

## 5) Sumber Kebenaran (Wajib Dibaca Dulu)

1. `AI-AGENT/TODO-ADMIN.md` (status task dan ownership)
2. `AI-AGENT/RULES-ADMIN.md` (aturan teknis wajib)
3. `server/AI-agent/agent-server.md` (konteks project lengkap: port, endpoint, tabel, socket, auth)
4. `server/AI-agent/table.sql` (schema + seed database)
5. `src/app/app.routes.ts` (map halaman admin)
6. `server/src/routes/admin/` (kontrak endpoint admin)
7. `server/src/controllers/admin/` + `server/src/modules/` (logika bisnis backend)

## 6) Aturan Wajib Frontend Admin

Ikuti aturan ini tanpa pengecualian:

1. Dilarang pakai fitur Angular experimental/preview.
2. Dilarang pakai `loadChildren`.
3. Request API wajib generic `any`:

```ts
this.http.get<any>(url, options)
this.http.post<any>(url, body, options)
```

4. Aksi back wajib `history.back()`.
5. Jangan ubah kontrak API backend tanpa instruksi eksplisit.
6. Jangan ubah task owner lain yang sedang `IN_PROGRESS`.
7. URL API selalu `${environment.apiBaseUrl}/admin/...` — jangan hardcode host/port di komponen.
8. Response diakses langsung (`res.data`, `res.data.rows`, `res.data.total`); jangan membuat interface untuk response API.
9. Endpoint `promos` dan `reports` di backend masih memakai `/*auth,*/` (belum terproteksi). Tetap kirim token seperti biasa, tetapi jangan menganggap endpoint itu aman.

### Catatan: Penggunaan `<any>` vs Interface/Class

Karena semua request HTTP wajib `<any>`, **interface TypeScript untuk response API ditiadakan** selama kontrak API belum final. Ini disengaja agar tidak ada overhead maintenance ketika shape response berubah.

Yang **boleh** tetap pakai interface/type:
- Model form input (contoh: `LoginForm`, `FilterParams`) — karena ini kontrak internal komponen, bukan dari API.
- State lokal yang kompleks di dalam komponen (opsional, jika membantu keterbacaan).

Yang **tidak perlu** dibuat:
- Interface untuk response HTTP (`MemberResponse`, `PointData`, dll.) — cukup akses properti langsung dari `response.data`.

Contoh benar:

```ts
// ✅ form model internal — boleh pakai interface
interface LoginForm {
  email: string;
  password: string;
}

// ✅ HTTP call — wajib <any>, URL dari environment
this.http.post<any>(`${environment.apiBaseUrl}/admin/auth/login`, payload)
  .subscribe(res => {
    const token = res.data.token; // akses langsung, tanpa cast
  });
```

## 7) Kontrak API Admin (Lengkap)

Semua endpoint butuh header `Authorization: Bearer <jwt admin>` (kecuali disebut lain). Response sukses selalu `{ success: true, message, data }`; list memakai `data.rows` + `data.total`.

### 7.1 Auth, ping, dan profil (mount `/api/admin`)

| Method | Endpoint | Dipakai di |
|---|---|---|
| POST | `/api/admin/auth/register` | belum dipakai FE (seed/manual) |
| POST | `/api/admin/auth/login` | `login.page.ts` → simpan `data.token` + `data.user` |
| GET | `/api/admin/ping` | belum dipakai FE (health check) |
| GET | `/api/admin/member/profile` | belum dipakai FE (legacy, profil user admin login) |
| GET | `/api/admin/member/points/history` | belum dipakai FE (legacy, history point user login) |

### 7.2 Members, redeems, tiers, transactions, points

| Method | Endpoint | Dipakai di |
|---|---|---|
| GET | `/api/admin/members` | `members-list` (`page`, `pageSize`, `search`, `tierId`) |
| GET | `/api/admin/members/:id` | `member-detail` |
| GET | `/api/admin/redemptions` | `redemptions-list` |
| GET | `/api/admin/redemptions/:id` | `redemption-detail` |
| GET | `/api/admin/tiers` | `tiers-list` |
| GET | `/api/admin/transactions` | `transactions-list` |
| GET | `/api/admin/transactions/outlets` | `transactions-list` (isi dropdown "Select Outlet") |
| GET | `/api/admin/transactions/:id` | `transaction-detail` |
| GET | `/api/admin/points` | `points-list` |
| GET | `/api/admin/points/:id` | `point-detail` |

### 7.3 Users dan token POS

| Method | Endpoint | Dipakai di |
|---|---|---|
| GET | `/api/admin/users` | `users-list` |
| POST | `/api/admin/users` | `users-list` (create) |
| GET | `/api/admin/users/:id` | `user-detail` |
| PUT | `/api/admin/users/:id` | `users-list` (update) |
| DELETE | `/api/admin/users/:id` | `users-list` (soft delete) |
| POST | `/api/admin/users/:id/tokens` | `user-detail` (generate `pos_live_*`) |
| DELETE | `/api/admin/users/:id/tokens/:tokenId` | `user-detail` (revoke token) |

### 7.4 Voucher, promo, upload

| Method | Endpoint | Dipakai di |
|---|---|---|
| GET | `/api/admin/vouchers` | `vouchers-list` |
| POST | `/api/admin/vouchers` | `vouchers-list` |
| GET | `/api/admin/vouchers/:id` | `voucher-detail` |
| PUT | `/api/admin/vouchers/:id` | `voucher-detail` |
| PUT | `/api/admin/vouchers/:id/merchants` | `voucher-detail` (array `merchantId`; kosong = global) |
| DELETE | `/api/admin/vouchers/:id` | `vouchers-list` |
| GET | `/api/admin/promos` | `promos-list` |
| POST | `/api/admin/promos` | `promos-list` |
| GET | `/api/admin/promos/:id` | `promo-detail` |
| PUT | `/api/admin/promos/:id` | `promo-detail` |
| PUT | `/api/admin/promos/:id/merchants` | `promo-detail` |
| DELETE | `/api/admin/promos/:id` | `promos-list` |
| POST | `/api/admin/uploads/image` | `voucher-detail`, `promo-detail` (multipart field `image`, maks 5 MB → `data.url`) |

⚠️ `promos` masih `/*auth,*/` di `src/routes/admin/admin.promos.routes.js` — belum terproteksi.

### 7.5 Report

| Method | Endpoint | Dipakai di |
|---|---|---|
| GET | `/api/admin/reports` | `reports.page` (registry 4 report) |
| GET | `/api/admin/reports/:reportKey?format=json\|html` | `reports.page` (default HTML) |

`reportKey` yang valid: `members`, `transactions-daily`, `members-logs`, `users-logs`. Template EJS di `server/src/reports/templates/`.

⚠️ `reports` juga masih `/*auth,*/` — belum terproteksi.

### 7.6 Import DBF Igourmate

| Method | Endpoint | Dipakai di |
|---|---|---|
| GET | `/api/admin/imports/igourmete` | `igourmete.page` (list batch) |
| POST | `/api/admin/imports/igourmete` | `igourmete.page` (upload `.dbf`, maks 20 MB) |
| GET | `/api/admin/imports/igourmete/:batchId` | `igourmete-batch.page` (detail + schema) |
| GET | `/api/admin/imports/igourmete/:batchId/rows` | `igourmete-batch.page` (`page`, `pageSize`, `severity`, `search`) |
| POST | `/api/admin/imports/igourmete/:batchId/commit` | `igourmete-batch.page` |
| DELETE | `/api/admin/imports/igourmete/:batchId` | belum dipakai FE (hapus batch `STAGED`) |

### 7.7 EpixPOS Check Sync

Batch dibuat oleh push dari **epicExport** (bukan upload dari admin), lalu direview/commit di `/epicpos` + `/epicpos/:batchId`.

| Method | Endpoint | Dipakai di |
|---|---|---|
| POST | `/api/v1/pos/checks` | epicExport (header `x-api-key`, bukan JWT admin) |
| GET | `/api/admin/imports/epicpos` | `epicpos.page` (list batch, `status`, `outletCode`, `search`) |
| GET | `/api/admin/imports/epicpos/:batchId` | `epicpos-batch.page` (detail + `canCommit`) |
| GET | `/api/admin/imports/epicpos/:batchId/rows` | `epicpos-batch.page` (`page`, `pageSize`, `severity`, `search`) |
| POST | `/api/admin/imports/epicpos/:batchId/commit` | `epicpos-batch.page` (upsert ke `transaction`) |
| DELETE | `/api/admin/imports/epicpos/:batchId` | `epicpos-batch.page` (hapus batch `STAGED`) |

Total **47 endpoint** admin + 1 endpoint push POS. Detail kontrak, contoh payload, dan catatan bisnis: `server/AI-agent/agent-server.md` bagian 6.3, `server/AI-agent/igourmate-dbf-import.md`, dan `server/AI-agent/epicpos-sync.md`.

Catatan:

- Jika butuh endpoint baru (agregasi dashboard, CRUD tier), AI boleh usulkan draft tetapi implementasi final harus align dengan keputusan Developer.
- Import CSV `member-sales` sudah **diarsipkan** ke `server/ARCHIVED/` — jangan dipakai lagi.

## 8) Pembagian Peran (AI vs Developer)

### AI Agent fokus

- Scaffolding page/module admin
- Integrasi API di sisi presentasi
- Tabel/filter/pagination untuk data admin
- Refactor aman tanpa mengubah behavior bisnis
- Update TODO dan change log

### Developer fokus

- Keputusan bisnis final
- Approval endpoint/kontrak baru
- Security policy produksi (role, permission, audit)
- QA/UAT final

### Pair (AI + Developer)

- Finalisasi spesifikasi endpoint list/detail/agregasi
- Validasi data parity dari DB ke UI admin
- Hardening sebelum release

## 9) Workflow Task yang Benar

1. Cek `TODO-ADMIN.md`.
2. Pilih task yang statusnya bukan `IN_PROGRESS` owner lain.
3. Set owner lalu ubah status jadi `IN_PROGRESS`.
4. Kerjakan perubahan kecil dan terfokus.
5. Validasi minimal: build sukses dan route target berjalan.
6. Ubah status ke `DONE` atau `REVIEW`.
7. Tambah entri change log dengan tanggal.

## 10) Definition of Done (DoD)

Task admin dianggap selesai jika:

- UI admin bisa diakses dan sesuai kebutuhan task
- Integrasi API berjalan tanpa menambah error compile
- Tidak melanggar `RULES-ADMIN.md`
- Tidak merusak flow auth/session admin
- `TODO-ADMIN.md` terupdate lengkap (owner, status, notes, changelog)

## 11) Larangan Umum

- Jangan hardcode data bisnis permanen di komponen.
- Jangan menambah dependency baru tanpa alasan kuat.
- Jangan refactor lintas banyak fitur dalam satu task kecil.
- Jangan mengubah endpoint backend existing tanpa komunikasi.

## 12) Struktur Frontend Admin (Aktual)

Struktur yang sudah berjalan (bukan lagi rekomendasi):

```
admin/src/
	app/
		app.component.ts
		app.config.ts          # router (hash + input binding), HttpClient + interceptor
		app.routes.ts          # login + shell: 19 route berkomponen + 2 redirect
		core/
			guards/auth.guard.ts
			interceptors/auth-token.interceptor.ts
			layout/admin-shell.component.ts|html   # sidebar, logout, versi build
			services/auth-session.service.ts
		features/
			auth/login/
			members/list/ + detail/
			redemptions/list/ + detail/
			tiers/list/
			transactions/list/ + detail/
			points/list/ + detail/
			vouchers/list/ + detail/
			promos/list/ + detail/
			users/list/ + detail/
			reports/
			igourmete/ + batch/
	environments/            # environment.ts (prod), environment.development.ts (localhost:3200)
	index.html               # Bootstrap 5.3.8 + icons via CDN
	styles.css
```

Konvensi penamaan: satu folder per halaman, file `*.page.ts` + `*.page.html`, nama class `XxxPage`. Tidak ada folder `shared/` dan **tidak ada Tailwind** di admin — styling memakai utility class Bootstrap + CSS di `src/styles.css`; helper kecil ditulis di dalam komponen.

## 13) Checklist AI Agent Sebelum Coding

- [ ] Sudah baca `TODO-ADMIN.md`
- [ ] Sudah baca `RULES-ADMIN.md`
- [ ] Sudah cek endpoint backend yang dipakai
- [ ] Sudah tahu dampak perubahan ke auth/routing
- [ ] Sudah rencanakan validasi build
- [ ] Sudah siap update changelog setelah selesai

## 14) Text / Label / Note Pakai Bahasa Inggris

Semua teks yang tampil di UI admin (heading, label form, tombol, placeholder, pesan error/sukses, empty state) memakai bahasa Inggris. Komentar kode dan dokumen internal boleh bahasa Indonesia.

Pelanggaran yang masih ada per 2026-11-26 (perbaiki saat menyentuh file terkait):

- `login.page.ts:34` — `'Email dan password wajib diisi.'`
- `login.page.ts:45` — `'Login gagal. Periksa email dan password.'`
- `reports.page.ts:58` — `'Gagal memuat daftar report.'`
- `reports.page.ts:109` — `'Gagal memuat report.'`
- `user-detail.page.ts:122` — `'Gagal menyalin token.'`

## 15) Riwayat Perubahan Dokumen

- **2026-11-26** — Diselaraskan dengan kode aktual (`admin/src/app`, `admin/src/index.html`, `admin/src/environments`, `server/src/routes/admin`):
  - Bootstrap 5.3.8 CSS, `bootstrap.bundle.min.js`, dan `bootstrap-icons` ternyata dimuat dari CDN di `index.html`; klaim lama "Bootstrap CSS via `angular.json`, Bootstrap JS tidak dipasang" dikoreksi.
  - Menambah port `4310`, base URL environment dev/prod, hash routing, dan catatan bahwa tidak ada service layer API (page memanggil `HttpClient` langsung).
  - Tabel komponen ng-bootstrap dikoreksi: yang dipakai hanya `NgbPaginationModule` dan `NgbDatepickerModule`.
  - Bagian 3 (Scope Fitur) ditulis ulang sesuai 11 halaman yang benar-benar ada, termasuk `point`, `vouchers`, `promos`, `reports`, `igourmete`.
  - Bagian 4 menambah `voucher`, `voucher_merchant`, `promo`, `promo_merchant`, `members_voucher`, `users_logs`, dan tabel staging DBF.
  - Bagian 7 diganti dari 6 endpoint baseline menjadi inventaris 42 endpoint beserta halaman pemakainya.
  - Path legacy dikoreksi dari `/api/admin/members/profile` menjadi `/api/admin/member/profile` (mount `router.use('/member', ...)`).
  - Bagian 12 diubah dari "rekomendasi struktur" menjadi struktur folder aktual; catatan "tidak ada Tailwind di admin" ditambahkan.
  - Menambah peringatan bahwa endpoint `promos` dan `reports` masih `/*auth,*/`.
