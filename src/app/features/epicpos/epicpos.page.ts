import { DecimalPipe, NgClass, NgFor, NgIf } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { environment } from '../../../environments/environment';

/**
 * Step 1 of the EpixPOS sync: review the staging batches pushed by epicExport.
 *
 * Unlike the Igourmate DBF import there is no file upload on this page — the POS
 * app (epicExport) pushes checks to `POST /api/v1/pos/checks` (API key) and the
 * resulting batches are reviewed/committed here.
 *
 * REST API (implemented in server/src/modules/sync/epicpos.service.js):
 *   GET    /api/admin/imports/epicpos              ?page=&pageSize=&status=&outletCode=&search=
 *   GET    /api/admin/imports/epicpos/:batchId
 *   GET    /api/admin/imports/epicpos/:batchId/rows
 *   POST   /api/admin/imports/epicpos/:batchId/commit
 *   DELETE /api/admin/imports/epicpos/:batchId
 */
@Component({
  selector: 'app-epicpos-page',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DecimalPipe, FormsModule, NgbPaginationModule],
  templateUrl: './epicpos.page.html'
})
export class EpicposPage implements OnInit {
  private readonly syncUrl = `${environment.apiBaseUrl}/admin/imports/epicpos`;

  // ---- staging batch list --------------------------------------------------
  batches: any[] = [];
  batchTotal = 0;
  batchPage = 1;
  batchPageSize = 10;
  batchStatus = '';
  batchOutlet = '';
  batchSearch = '';
  loadingBatches = false;
  batchListError = '';
  pageSizeOptions = [10, 25, 50, 100, 200];

  showApi = false;

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {
    this.loadBatches();
  }

  showApiEndpoints(): void {
    this.showApi = !this.showApi;
  }

  // ---- staging batch list --------------------------------------------------
  loadBatches(): void {
    const params: any = { page: this.batchPage, pageSize: this.batchPageSize };

    if (this.batchStatus) {
      params.status = this.batchStatus;
    }
    if (this.batchOutlet.trim()) {
      params.outletCode = this.batchOutlet.trim();
    }
    if (this.batchSearch.trim()) {
      params.search = this.batchSearch.trim();
    }

    this.loadingBatches = true;
    this.batchListError = '';

    this.http.get<any>(this.syncUrl, { params }).subscribe({
      next: (res) => {
        const data = res?.data;
        this.batches = data?.batches || [];
        this.batchTotal = data?.total || 0;
        this.loadingBatches = false;
      },
      error: (err) => {
        this.batches = [];
        this.batchTotal = 0;
        this.loadingBatches = false;
        this.batchListError =
          err?.error?.message || 'Failed to load the EpixPOS staging batches.';
      }
    });
  }

  onBatchFilterChange(): void {
    this.batchPage = 1;
    this.loadBatches();
  }

  onBatchPageChange(newPage: number): void {
    this.batchPage = newPage;
    this.loadBatches();
  }

  resetFilters(): void {
    this.batchStatus = '';
    this.batchOutlet = '';
    this.batchSearch = '';
    this.batchPage = 1;
    this.loadBatches();
  }

  openBatch(batchId: number): void {
    this.router.navigate(['/epicpos', batchId]);
  }

  // ---- template helpers ----------------------------------------------------
  statusClass(status: string | null | undefined): string {
    if (status === 'COMMITTED') {
      return 'bg-success';
    }
    if (status === 'REJECTED') {
      return 'bg-secondary';
    }
    return 'bg-primary';
  }

  windowLabel(batch: any): string {
    const startDate = batch?.window?.startDate;
    const endDate = batch?.window?.endDate;

    if (!startDate && !endDate) {
      return '-';
    }
    if (!endDate || startDate === endDate) {
      return startDate || endDate;
    }
    return `${startDate || '...'} → ${endDate}`;
  }
}
