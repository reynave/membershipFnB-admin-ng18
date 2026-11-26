import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgFor, NgIf, DecimalPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbDatepickerModule, NgbDateStruct, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

/**
 * Point ledger: browse every row of the `points` table (point in / point out)
 * with search, type/archived filters and a transaction date range.
 * REST API: GET /api/admin/points
 */
@Component({
  selector: 'app-points-list',
  standalone: true,
  imports: [RouterLink, NgFor, NgIf, DecimalPipe, DatePipe, FormsModule, NgbPaginationModule, NgbDatepickerModule],
  templateUrl: './points-list.page.html'
})
export class PointsListPage implements OnInit {
  points: any[] = [];
  total = 0;
  page = 1;
  pageSize = 10;
  search = '';
  filterType = '';
  filterArchived = '';
  loading = false;
  loadError = '';
  summary: any = { totalPointIn: 0, totalPointOut: 0, balance: 0 };

  inputDateFrom: NgbDateStruct | null = null;
  inputDateTo: NgbDateStruct | null = null;
  private readonly minDateFloor: NgbDateStruct = { year: 1900, month: 1, day: 1 };

  constructor(private http: HttpClient) {}

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.loadError = '';

    const params: any = { page: this.page, pageSize: this.pageSize };
    if (this.search.trim()) {
      params.search = this.search.trim();
    }
    if (this.filterType) {
      params.type = this.filterType;
    }
    if (this.filterArchived !== '') {
      params.archived = this.filterArchived;
    }
    const inputDateFrom = this.toApiDate(this.inputDateFrom);
    const inputDateTo = this.toApiDate(this.inputDateTo);
    if (inputDateFrom) {
      params.inputDateFrom = inputDateFrom;
    }
    if (inputDateTo) {
      params.inputDateTo = inputDateTo;
    }

    this.http.get<any>(`${environment.apiBaseUrl}/admin/points`, { params }).subscribe({
      next: (res) => {
        this.points = res.data?.rows || [];
        this.total = res.data?.total || 0;
        this.summary = res.data?.summary || { totalPointIn: 0, totalPointOut: 0, balance: 0 };
        this.loading = false;
      },
      error: (err) => {
        this.points = [];
        this.total = 0;
        this.summary = { totalPointIn: 0, totalPointOut: 0, balance: 0 };
        this.loading = false;
        this.loadError = err?.error?.message || 'Failed to load points.';
      }
    });
  }

  onFilterChange(): void {
    this.page = 1;
    this.load();
  }

  onReset(): void {
    this.search = '';
    this.filterType = '';
    this.filterArchived = '';
    this.inputDateFrom = null;
    this.inputDateTo = null;
    this.page = 1;
    this.load();
  }

  onInputDateFromChange(): void {
    if (this.inputDateFrom && this.inputDateTo && this.compareDateStruct(this.inputDateTo, this.inputDateFrom) < 0) {
      this.inputDateTo = this.inputDateFrom;
    }

    this.onFilterChange();
  }

  onInputDateToChange(): void {
    this.onFilterChange();
  }

  get inputDateToMinDate(): NgbDateStruct {
    return this.inputDateFrom || this.minDateFloor;
  }

  onPageChange(): void { this.load(); }

  private toApiDate(value: NgbDateStruct | null): string | null {
    if (!value) {
      return null;
    }

    const year = String(value.year).padStart(4, '0');
    const month = String(value.month).padStart(2, '0');
    const day = String(value.day).padStart(2, '0');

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
