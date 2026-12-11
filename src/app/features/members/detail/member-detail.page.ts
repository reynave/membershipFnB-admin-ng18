import { Component, OnInit, Input } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgFor, NgClass, NgIf, DecimalPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { NgbDatepickerModule, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { environment } from '../../../../environments/environment';

/**
 * Detail member + riwayat point / transaksi / voucher.
 *
 * Kartu **Transaction History** difilter lewat query params halaman ini (dipakai
 * link dari halaman Sales supaya periodenya sama):
 *   /#/members/00002023000000000675?startDate=2026-01-01&endDate=2026-12-31
 * Keduanya opsional dan formatnya `YYYY-MM-DD`; tombol Filter/Reset hanya
 * memperbarui URL (replaceUrl) sehingga halaman tetap bisa di-bookmark.
 *
 * API: GET {apiBaseUrl}/admin/members/:id?startDate=&endDate=
 *   -> data.transactionHistory + data.transactionSummary
 */
@Component({
  selector: 'app-member-detail',
  standalone: true,
  imports: [RouterLink, NgFor, NgClass, NgIf, DecimalPipe, DatePipe, FormsModule, NgbDatepickerModule],
  templateUrl: './member-detail.page.html'
})
export class MemberDetailPage implements OnInit {
  @Input() id!: string;
  history = history;

  member: any = null;
  balance: any = { totalPointIn: 0, totalPointOut: 0, balance: 0 };
  pointHistory: any[] = [];
  voucherHistory: any[] = [];
  transactionHistory: any[] = [];
  transactionSummary: any = {
    totalTransactions: 0, totalAmount: 0, totalRedeem: 0, startDate: null, endDate: null
  };

  // Filter Transaction History (mirror dari query params).
  startDate: NgbDateStruct | null = null;
  endDate: NgbDateStruct | null = null;

  loading = false;
  historyLoading = false;
  errorMsg = '';
  trxErrorMsg = '';
  private readonly minDateFloor: NgbDateStruct = { year: 1900, month: 1, day: 1 };

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    // Query params adalah sumber kebenaran filter: perubahan URL (tombol Filter,
    // Reset, atau link dari halaman Sales) otomatis memuat ulang data.
    this.route.queryParams.subscribe((params) => {
      this.startDate = this.parseApiDate(params['startDate']);
      this.endDate   = this.parseApiDate(params['endDate']);
      this.load();
    });
  }

  load(): void {
    const start = this.toApiDate(this.startDate);
    const end   = this.toApiDate(this.endDate);

    if (start && end && end < start) {
      this.trxErrorMsg = 'End Date tidak boleh lebih kecil dari Start Date.';
      return;
    }

    const params: any = {};
    if (start) { params['startDate'] = start; }
    if (end)   { params['endDate']   = end; }

    const initialLoad = !this.member;

    this.loading = initialLoad;
    this.historyLoading = true;
    this.trxErrorMsg = '';

    this.http.get<any>(`${environment.apiBaseUrl}/admin/members/${this.id}`, { params }).subscribe({
      next: (res) => {
        this.member      = res.data.member;
        this.balance     = res.data.balance;
        this.pointHistory = res.data.history;
        this.voucherHistory = res.data.voucherHistory || [];
        this.transactionHistory = res.data.transactionHistory || [];
        this.transactionSummary = res.data.transactionSummary || this.transactionSummary;
        this.loading     = false;
        this.historyLoading = false;
      },
      error: (err) => {
        const message = err?.error?.message || 'Gagal memuat data member.';
        this.loading = false;
        this.historyLoading = false;

        if (initialLoad) {
          this.errorMsg = message;
        } else {
          this.trxErrorMsg = message;
        }
      }
    });
  }
  /** Tombol Filter: simpan rentang ke query params (URL ikut berubah). */
  applyFilter(): void {
    const start = this.toApiDate(this.startDate);
    const end   = this.toApiDate(this.endDate);

    if (start && end && end < start) {
      this.trxErrorMsg = 'End Date tidak boleh lebih kecil dari Start Date.';
      return;
    }

    const queryParams: any = {};
    if (start) { queryParams['startDate'] = start; }
    if (end)   { queryParams['endDate']   = end; }

    this.router.navigate([], { relativeTo: this.route, queryParams, replaceUrl: true });
  }

  /** Reset = hapus `startDate`/`endDate` dari URL (tampilkan semua transaksi). */
  resetFilter(): void {
    const hadParams = !!this.toApiDate(this.startDate) || !!this.toApiDate(this.endDate);

    this.startDate = null;
    this.endDate   = null;
    this.trxErrorMsg = '';

    if (!hadParams) {
      this.load();
      return;
    }

    this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  onStartDateChange(): void {
    if (this.startDate && this.endDate && this.compareDateStruct(this.endDate, this.startDate) < 0) {
      this.endDate = this.startDate;
    }
  }

  onEndDateChange(): void {
    if (this.startDate && this.endDate && this.compareDateStruct(this.endDate, this.startDate) < 0) {
      this.endDate = this.startDate;
    }
  }

  /** Label periode aktif di kartu Transaction History. */
  get transactionRangeLabel(): string {
    const start = this.toApiDate(this.startDate) || 'All';
    const end   = this.toApiDate(this.endDate) || 'All';

    return `${start} → ${end}`;
  }

  get minDate(): NgbDateStruct {
    return this.minDateFloor;
  }

  get endDateMinDate(): NgbDateStruct {
    return this.startDate || this.minDateFloor;
  }

  private parseApiDate(value: any): NgbDateStruct | null {
    const raw = value === undefined || value === null ? '' : String(value).trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);

    if (!match) {
      return null;
    }

    return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  }

  private toApiDate(value: NgbDateStruct | null): string | null {
    if (!value) {
      return null;
    }

    const year  = String(value.year).padStart(4, '0');
    const month = String(value.month).padStart(2, '0');
    const day   = String(value.day).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private compareDateStruct(a: NgbDateStruct, b: NgbDateStruct): number {
    if (a.year !== b.year) {
      return a.year - b.year;
    }

    if (a.month !== b.month) {
      return a.month - b.month;
    }

    return a.day - b.day;
  }
}
