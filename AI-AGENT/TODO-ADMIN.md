# TODO ADMIN

Task board untuk pengembangan frontend Angular Admin - Membership System.

## Status Legend
| Simbol | Status |
|---|---|
| ✅ | DONE |
| 🟨 | IN_PROGRESS |
| ⬜ | TODO |
| 🔴 | BLOCKED |

---

## Scope Note

File ini sekarang khusus untuk frontend Angular Admin.
Task backend REST API Admin dipisahkan ke `server/AI-agent/todo-admin-server.md`.

---

## Task Board

| Status | ID | Judul | Deskripsi | Owner | Progress | Priority | Depends | Notes |
|---|---|---|---|---|---|---|---|---|
| ✅ | T-000 | Setup Bootstrap + ng-bootstrap | Install bootstrap@5.3.8, @popperjs/core, @ng-bootstrap/ng-bootstrap@17 + pasang CSS di angular.json | AI | DONE | High | - | Build sukses |
| ✅ | T-001 | AGENT-ADMIN.md | Playbook AI Agent lengkap: scope, DB schema, rules, struktur folder | AI | DONE | High | - | Termasuk aturan <any> vs interface |
| ✅ | T-002 | Routing + App Shell | app.routes.ts + AdminShellComponent + protected routes | AI | DONE | High | T-000 | Login tanpa shell, halaman utama pakai shell |
| ✅ | T-003 | Halaman Login | Form login admin: email + password + tombol submit | AI | DONE | High | T-002 | Sudah terhubung API |
| ✅ | T-004 | Members List | Tabel member + search/filter/pagination | AI | DONE | High | T-002 | Sudah live API |
| ✅ | T-005 | Member Detail | Profil member, saldo point, histori point | AI | DONE | High | T-004 | Sudah live API |
| ✅ | T-006 | Redemptions List | Tabel redeem global + filter | AI | DONE | Medium | T-002 | Sudah live API |
| ✅ | T-007 | Redemption Detail | Detail redeem (code, approval, member, amount) | AI | DONE | Medium | T-006 | Sudah live API |
| ✅ | T-008 | Tiers List | Master data tier + konfigurasi | AI | DONE | Medium | T-002 | Sudah live API |
| ✅ | T-009 | Transactions List | Ledger transaksi point in/out | AI | DONE | Medium | T-002 | Sudah live API |
| ✅ | T-010 | Transaction Detail | Detail transaksi (bill, point, member, merchant) | AI | DONE | Medium | T-009 | Sudah live API |
| ✅ | T-011 | Users List | Daftar admin/staff + ringkasan token POS | AI | DONE | Low | T-002 | Sudah live API |
| ✅ | T-012 | User Detail | Profil admin + list/create/delete token POS per merchant | AI | DONE | Low | T-011 | Opaque token lifecycle aktif |
| ✅ | T-013 | Auth Session Service | localStorage JWT, getCurrentUser(), clearSession() | AI | DONE | High | T-003 | Selesai |
| ✅ | T-014 | HTTP Interceptor | Auto sisipkan Authorization: Bearer | AI | DONE | High | T-013 | Selesai |
| ✅ | T-015 | Auth Guard | Redirect ke /login jika belum login | AI | DONE | High | T-013 | Selesai |
| ✅ | T-016 | Integrasi API Auth | POST /api/admin/auth/login, simpan token ke session | AI | DONE | High | T-014, T-015 | Selesai |
| ✅ | T-019 | Integrasi API Members | List + detail member dari API nyata | AI | DONE | High | - | Endpoint backend tersedia |
| ✅ | T-022 | Integrasi API Transactions + Redemptions | Tabel transaksi/redeem dari API nyata | AI | DONE | Medium | - | Endpoint backend tersedia |
| ✅ | T-024 | Integrasi API Tiers | Read master tier dari API | AI | DONE | Medium | - | Endpoint backend tersedia |
| ✅ | T-027 | UI Bahasa Inggris | Ubah label/text UI admin dari Indonesia ke Inggris | AI | DONE | Medium | T-003..T-012 | Konsistensi UI selesai |
| ✅ | T-028 | Vouchers List + CRUD Header | Halaman voucher list + create/update/delete (soft delete) untuk data header voucher | AI | DONE | High | T-002 | Delete pakai `presence=0`, build sukses |
| ✅ | T-029 | Voucher Detail Merchant Scope | Halaman detail voucher untuk atur relasi `voucher_merchant`; kosong = voucher global | AI | DONE | High | T-028 | Save merchant scope via API detail |
| ✅ | T-030 | Member Detail Voucher History | Tambah list riwayat redeem voucher (`members_voucher`) di halaman member detail | AI | DONE | Medium | T-005, T-029 | Ditampilkan di Member Detail |
| ✅ | T-031 | Promo List + CRUD Header | Halaman promo list + create/update/delete (soft delete) untuk info promo di app | AI | DONE | High | T-002 | Build sukses |
| ✅ | T-032 | Promo Detail Merchant Scope | Halaman detail promo untuk atur relasi `promo_merchant`; kosong = promo global | AI | DONE | High | T-031 | API + UI tervalidasi |
| ✅ | T-033 | CSV Upload Preview | Reusable component `app-csv-upload-preview` + halaman `/csv-upload`: pilih/drag-drop CSV, preview tabel + pagination, validasi, lalu upload ke REST API | AI | DONE | Medium | T-002 | Build sukses. Endpoint import backend belum ada, URL diisi manual di halaman |
| ✅ | T-034 | Igourmate DBF Import | Halaman `/igourmete` (upload `.dbf`, daftar staging batch) dan `/igourmete/:batchId` (ringkasan batch, staged rows, field schema, commit). Tidak ada parser DBF di Angular | AI | DONE | Medium | T-002, T-033 | Terhubung ke `POST/GET/GET/GET/POST /api/admin/imports/igourmete`; `tsc` + `ng build` sukses |
| 🟨 | T-035 | Igourmate DBF — kontrak data | Finalisasi mapping kolom DBF → tabel membership (member id, class, sales) sebelum commit ke membership | AI | IN_PROGRESS | Medium | T-034 | `DAILY_CHECK` → `transaction` sudah jalan (`syncType='dbf_igourmate'`); kolom tujuan di `members` + mapping `SALES` masih butuh keputusan Developer |
| ✅ | T-036 | Igourmate DBF — integrasi REST API | Sambungkan halaman `/igourmete` + `/igourmete/:batchId` ke endpoint server (upload, list batch, rows, commit) | AI | DONE | Medium | T-034, S-023 | Endpoint server aktif; `ng build` sukses |
| ✅ | T-037 | Points List + Detail | Halaman `/point` (ringkasan point in/out/net dari tabel `points`, filter search/type/archived/rentang tanggal, paginasi) dan `/point/:id` (point entry + bill, member, merchant, tier) | AI | DONE | Medium | T-002, S-024 | Terhubung ke `GET /api/admin/points` + `GET /api/admin/points/:id`; `ng build` sukses |
| ✅ | T-038 | Member ID String di Admin App | Sesuaikan admin app dengan `members.id VARCHAR(50)` (kode 20 digit, bukan auto-increment): detail member tidak lagi meng-`parseInt` id | AI | DONE | High | T-005, S-023 | `GET /api/admin/members/:id` menerima id string + guard 404; `npm run build` sukses |

| 🟨 | T-026 | QA Visual | Cek semua halaman responsif + edge state kosong, validasi report filter, error handling, datepicker, dan build fix | PAIR | IN_PROGRESS | Low | T-019, T-022, T-024 | Validasi report filter, error handling, datepicker, build fix Angular sukses |
| ⬜ | T-025 | Dashboard KPI | Agregat: total member, point, redeem hari ini | PAIR | TODO | Low | T-019, T-022 | Fase berikutnya |

---

## Change Log

| Tanggal | ID Task | Perubahan | Oleh |
|---|---|---|---|
| 2026-04-21 | T-000..T-012 | Setup UI awal (shell, login, members, redemptions, tiers, transactions, users) | AI |
| 2026-04-21 | T-013..T-016 | Auth session + interceptor + guard + integrasi login admin | AI |
| 2026-04-21 | T-019, T-022, T-024 | Integrasi seluruh halaman admin ke API nyata | AI |
| 2026-04-21 | T-012 | Tambah manajemen POS token (create/delete/copy) di User Detail | AI |
| 2026-04-21 | T-027 | Standardisasi label Angular Admin ke bahasa Inggris | AI |
| 2026-04-21 | - | Pisah board backend admin ke `server/AI-agent/todo-admin-server.md` | AI |
| 2026-04-22 | T-028..T-030 | Tambah planning modul Voucher (header CRUD, merchant scope detail, history di member detail) | AI |
| 2026-04-22 | T-028..T-030 | Implementasi modul Voucher frontend selesai + build Angular sukses | AI |
| 2026-04-22 | T-026 | Validasi report filter, error handling, datepicker, build fix Angular sukses | AI |
| 2026-04-22 | T-031..T-032 | Tambah planning modul Promo (header CRUD + merchant scope detail) | AI |
| 2026-04-22 | T-031..T-032 | Implementasi modul Promo frontend selesai + build Angular sukses | AI |
| 2026-04-23 | T-026, T-031..T-032 | Added `birthdayMember`, `birthdayAfter`, `birthdayBefore` fields: UI inputs in promo detail, backend create/update support; fixed Angular template binding and removed stray code. `ng build` completed successfully (bundle warning). | AI |
| 2026-06-10 | T-033 | Added reusable CSV upload preview component (shared/components/csv-upload-preview) and /csv-upload page + sidebar menu. `ng build` succeeded. | AI |
| 2026-11-19 | T-033 | POS import dipecah jadi 2 halaman: `/csv-upload` (upload report + tabel "Staging batches" dari `GET /member-sales`) dan `/csv-upload/:batchId` (Staging batch #ID dari `import_batch`/`import_line`/`import_member`). Upload sukses langsung redirect ke halaman batch. Endpoint baru `GET /api/admin/imports/member-sales` (list batch, filter status/search + paginasi). `ng build` sukses. | AI |
| 2026-11-26 | T-034 | Tampilan modul Igourmate DBF: `/igourmete` (dropzone `.dbf`, ringkasan file, pilihan encoding, checkbox override, panel "What happens next", tabel staging batches + filter + paginasi) dan `/igourmete/:batchId` (ringkasan batch, tab Staged rows & Field schema, filter severity/search, paginasi, aksi commit). **Tidak ada parser DBF di Angular** — `features/igourmete/dbf-reader.ts` dihapus, file dikirim apa adanya dan parsing/validasi dilakukan server. Sidebar: entri `Igourmate DBF`; label `/csv-upload` jadi `POS Import (CSV)`. Route `igourmete` di `app.routes.ts` (sebelumnya kosong) diperbaiki. `tsc` + `ng build` sukses. Kontrak REST API: `server/AI-agent/igourmate-dbf-import.md`. | AI |
| 2026-11-26 | T-034, T-036 | Integrasi Igourmate DBF ke REST API nyata: upload `.dbf` (parser `dbffile` di server), list/detail/rows/commit/delete memakai `dbf_import_batch` + `dbf_igourmete_daily`. Label dataset `DAILY_CHECK` ditambahkan; teks "REST API belum tersedia" dibersihkan. `tsc` + `ng build` sukses. | AI |
| 2026-11-26 | T-034, T-035 | Kolom `dbf_igourmete_daily.member` ditambahkan dan diisi dari `FMEMBER` (fallback `MEMBERID`); ikut dikembalikan di `GET /:batchId/rows` dan bisa dicari lewat `search`. DDL + smoke test (service 30, HTTP 17) diperbarui. | AI |
| 2026-11-26 | T-035 | Commit batch kini mengirim `dbf_igourmete_daily` ke `transaction` (`checkUid`, `memberId`, `bill=checkDate.checkNo`, `billDate=timeOpen`, `syncType='dbf_igourmate'`); smoke test service 34 + HTTP 19. | AI |
| 2026-11-26 | T-037 | Halaman Points: `/point` (summary point in/out/net, filter search/type/archived/rentang tanggal, paginasi) dan `/point/:id` (point entry, bill info, member/merchant/tier). Route + sidebar "Points" ditambahkan, memakai endpoint baru `GET /api/admin/points` dan `GET /api/admin/points/:id`. `ng build` sukses. | AI |
| 2026-11-26 | T-007, T-037 | `GET /api/admin/transactions` + `/:id` diubah jadi berbasis tabel `transaction` (point diagregasi per `transactionId`), sehingga `/transactions` menampilkan semua transaksi (termasuk yang belum punya point) dan detail memakai `transaction.id`. Badge `Redeem` di daftar ikut tampil bila `totalRedeem > 0`. `ng build` sukses. | AI |
| 2026-11-26 | T-033 | Modul CSV import diarsipkan: halaman `/csv-upload` + `/csv-upload/:batchId` + komponen `app-csv-upload-preview` sudah tidak ada di repo, dan backend `/api/admin/imports/member-sales` (route, controller, parser/validator/service, script test, docs) dipindah ke `server/ARCHIVED/`. Pengganti: modul Igourmate DBF (T-034). | AI |
| 2026-11-26 | T-038 | Menyesuaikan admin app dengan `members.id VARCHAR(50)` (kode 20 digit): detail member memakai id string (tidak di-`parseInt`), tabel `members` di `AGENT-ADMIN.md` dikoreksi. `npm run build` sukses. | AI |
| 2026-12-01 | T-039 | Tampilan modul EpixPOS sync: `/epicpos` (list staging batch push epicExport, filter status/outlet/search, paginasi, panel "How the data arrives" + daftar endpoint) dan `/epicpos/:batchId` (ringkasan batch, staged checks + filter severity/search/paginasi + raw JSON, aksi commit dan delete batch `STAGED`). Data dari `epicpos_sync_batch`/`epicpos_check_daily`; commit meng-upsert ke `transaction` (`syncType='EpixPOS'`). Route `epicpos` di `app.routes.ts` (sebelumnya kosong) diperbaiki + sidebar "EpixPOS Sync". `npm run build` sukses. Kontrak REST: `server/AI-agent/epicpos-sync.md`. | AI |

| 2026-12-01 | T-040 | Filter halaman `/transactions` diperbaiki: `Input Date From` default kemarin dan `Input Date To` default hari ini, tabel kosong sampai user menekan tombol **Filter** (tombol lama ternyata memanggil `onReset`), tombol reset dipisah, tanggal To tidak bisa lebih kecil dari From, plus state loading/empty. Endpoint `GET /api/admin/transactions?inputDateFrom&inputDateTo&search` diverifikasi lewat HTTP smoke check (10 assertion). `npm run build` sukses. | AI |
| 2026-12-01 | T-041 | Menyesuaikan halaman `/transactions` setelah endpoint berhenti membaca tabel `points`: kolom `DATE` memakai `billDate`, kartu "Point Entry" di detail diganti "Redeem & Status" (totalRedeem, redeemCode, approvalCode, status, outletCode, archived, updateDate), kolom point yang dikomentari di daftar dibersihkan, field `filterType` mati dihapus. `npm run build` sukses. | AI |
| 2026-12-01 | T-042 | Halaman `/transactions`: dropdown **Select Outlet** (`All Outlets` + daftar outlet) diisi dari endpoint baru `GET /api/admin/transactions/outlets` sekali saat halaman dibuka, nilai terpilih dikirim sebagai `?outletCode=` saat filter, dan ikut dikosongkan tombol reset. `ng build` sukses. | AI |

| 2026-12-01 | T-043 | Halaman `/members/:id`: kartu **Transaction History** (ID, Bill + `syncType`, Merchant, Outlet, Amount, Redeem + `redeemCode`, Status, Date, tombol ke `/transactions/:id`) diisi dari field baru `transactionHistory` pada `GET /api/admin/members/:id`; ada empty state dan badge jumlah baris. `DatePipe` ditambahkan ke `imports`. `ng build` sukses. | AI |

| 2026-12-01 | T-044 | Halaman `/users/:id`: kartu **Login History** (ID, Status Success/Failed, Note, Date) diisi dari field baru `loginHistory` pada `GET /api/admin/users/:id` (maks 30 log terbaru, `users_logs`), lengkap dengan empty state dan badge jumlah baris. `ng build` sukses. | AI |
| 2026-12-02 | T-045 | Halaman `/transactions`: filter rentang tanggal kini memakai **billDate** (`transaction.billDate`) — label datepicker jadi `Bill Date From` / `Bill Date To`, header kolom `DATE` → `BILL DATE`, teks empty state menyebut Bill Date. Query param tetap `inputDateFrom`/`inputDateTo` (kontrak API tidak berubah); backend yang memfilter `DATE(t.billDate)`. `ng build` sukses. | AI |

