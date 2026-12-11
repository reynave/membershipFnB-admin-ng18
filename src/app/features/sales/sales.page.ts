import { Component, OnInit } from '@angular/core';
import { NgFor, NgIf, DecimalPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { NgbDatepickerModule, NgbDateStruct, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { environment } from '../../../environments/environment';

/**
 * Halaman Sales: akumulasi penjualan **per memberId** dari tabel `transaction`,
 * dengan filter tier member (select) + start/end date (rentang BILL DATE).
 *
 * API: GET {apiBaseUrl}/admin/transactions/sales-by-member
 *   ?tierId=&inputDateFrom=&inputDateTo=&page=&pageSize=
 * Satu baris = satu member (SUM `transaction.totalAmount` untuk seluruh
 * transaksinya pada period + tier yang dipilih).
 */
@Component({
  selector: 'app-sales-page',
  standalone: true,
  imports: [NgFor, NgIf, DecimalPipe, DatePipe, FormsModule, RouterLink, NgbPaginationModule, NgbDatepickerModule],
  templateUrl: './sales.page.html'
})
export class SalesPage implements OnInit {
  rows: any[] = [];
  tiers: any[] = [];
  tierId = '';
  startDate: NgbDateStruct | null = null;
  endDate: NgbDateStruct | null = null;
  page = 1;
  pageSize = 20;
  total = 0;
  totalTransactions = 0;
  totalAmount = 0;
  loading = false;
  errorMsg = '';
  private readonly minDateFloor: NgbDateStruct = { year: 1900, month: 1, day: 1 };

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    // Default rentang: awal bulan berjalan s/d hari ini, lalu langsung dimuat.
    this.applyDefaultDates();
    this.loadTiers();
    this.load();
  }

  /** Opsi dropdown tier dari GET /api/admin/tiers. */
  loadTiers(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/admin/tiers`).subscribe({
      next: (res) => { this.tiers = Array.isArray(res?.data) ? res.data : []; },
      error: ()    => { this.tiers = []; }
    });
  }

  load(): void {
    const start = this.toApiDate(this.startDate);
    const end   = this.toApiDate(this.endDate);

    if (start && end && end < start) {
      this.errorMsg = 'End Date tidak boleh lebih kecil dari Start Date.';
      return;
    }

    this.loading = true;
    this.errorMsg = '';

    const params: any = { page: this.page, pageSize: this.pageSize };
    if (this.tierId) { params['tierId'] = this.tierId; }
    if (start)       { params['inputDateFrom'] = start; }
    if (end)         { params['inputDateTo'] = end; }

    this.http.get<any>(`${environment.apiBaseUrl}/admin/transactions/sales-by-member`, { params }).subscribe({
      next: (res) => {
        this.rows              = res?.data?.rows || [];
        this.total             = Number(res?.data?.total || 0);
        this.totalTransactions = Number(res?.data?.totalTransactions || 0);
        this.totalAmount       = Number(res?.data?.totalAmount || 0);
        this.loading           = false;
      },
      error: (err) => {
        this.rows              = [];
        this.total             = 0;
        this.totalTransactions = 0;
        this.totalAmount       = 0;
        this.loading           = false;
        this.errorMsg          = err?.error?.message || 'Gagal memuat data sales.';
      }
    });
  }

  /** Rata-rata omzet per member (total omzet / jumlah member yang bertransaksi). */
  get averagePerMember(): number {
    return this.total ? this.totalAmount / this.total : 0;
  }

  /** Query params ke halaman detail member: periode aktif ikut dibawa agar
   *  kartu Transaction History di sana terbuka dengan rentang yang sama. */
  get memberQueryParams(): any {
    const params: any = {};
    const start = this.toApiDate(this.startDate);
    const end   = this.toApiDate(this.endDate);

    if (start) { params['startDate'] = start; }
    if (end)   { params['endDate']   = end; }

    return params;
  }

  /** Label rentang tanggal aktif di header (yyyy-mm-dd). */
  get dateRangeLabel(): string {
    const start = this.toApiDate(this.startDate) || 'All';
    const end   = this.toApiDate(this.endDate) || 'All';

    return `${start} → ${end}`;
  }

  get endDateMinDate(): NgbDateStruct {
    return this.startDate || this.minDateFloor;
  }

  onFilterChange(): void {
    this.page = 1;
    this.load();
  }

  onPageChange(): void {
    this.load();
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

  resetFilters(): void {
    this.tierId = '';
    this.page = 1;
    this.applyDefaultDates();
    this.load();
  }

  tierBadge(tier: string): string {
    const map: any = {
      blue: 'badge bg-primary', silver: 'badge bg-secondary',
      gold: 'badge bg-warning text-dark', platinum: 'badge bg-info text-dark',
    };
    return map[String(tier || '').toLowerCase()] || 'badge bg-light text-dark border';
  }

  private applyDefaultDates(): void {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    this.startDate = this.toNgbDate(firstDayOfMonth);
    this.endDate   = this.toNgbDate(today);
  }

  private toNgbDate(value: Date): NgbDateStruct {
    return { year: value.getFullYear(), month: value.getMonth() + 1, day: value.getDate() };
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
