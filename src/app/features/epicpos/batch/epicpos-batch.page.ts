import { DecimalPipe, JsonPipe, NgClass, NgFor, NgIf } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { environment } from '../../../../environments/environment';

/**
 * Step 2 of the EpixPOS sync: inspect one staging batch pushed by epicExport and
 * commit it to `transaction`.
 *
 * REST API (implemented in server/src/modules/sync/epicpos.service.js):
 *   GET    /api/admin/imports/epicpos/:batchId            batch header + counts
 *   GET    /api/admin/imports/epicpos/:batchId/rows       ?page=&pageSize=&severity=&search=
 *   POST   /api/admin/imports/epicpos/:batchId/commit     upsert valid rows to `transaction`
 *   DELETE /api/admin/imports/epicpos/:batchId            only batch with status STAGED
 */
@Component({
  selector: 'app-epicpos-batch-page',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DecimalPipe, JsonPipe, FormsModule, RouterLink, NgbPaginationModule],
  templateUrl: './epicpos-batch.page.html'
})
export class EpicposBatchPage implements OnInit {
  private readonly syncUrl = `${environment.apiBaseUrl}/admin/imports/epicpos`;

  batchId: number | null = null;

  // ---- batch state ---------------------------------------------------------
  batch: any | null = null;
  loadingBatch = false;
  loadError = '';
  notFound = false;

  // ---- staged row state ----------------------------------------------------
  rows: any[] = [];
  rowTotal = 0;
  rowPage = 1;
  rowPageSize = 50;
  rowSeverity = '';
  rowSearch = '';
  loadingRows = false;

  pageSizeOptions = [10, 25, 50, 100, 200];

  // ---- commit state --------------------------------------------------------
  committing = false;
  commitError = '';
  commitResult: any | null = null;

  // ---- delete state --------------------------------------------------------
  deleting = false;
  deleteError = '';

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('batchId'));

      if (!Number.isInteger(id) || id <= 0) {
        this.router.navigate(['/epicpos']);
        return;
      }

      this.batchId = id;
      this.batch = null;
      this.loadError = '';
      this.notFound = false;

      this.rows = [];
      this.rowTotal = 0;
      this.rowPage = 1;
      this.rowSeverity = '';
      this.rowSearch = '';

      this.committing = false;
      this.commitError = '';
      this.commitResult = null;

      this.deleting = false;
      this.deleteError = '';

      this.reloadAll();
    });
  }

  reloadAll(): void {
    this.loadBatch();
    this.loadRows();
  }

  loadBatch(): void {
    if (!this.batchId) {
      return;
    }

    this.loadingBatch = true;
    this.http.get<any>(`${this.syncUrl}/${this.batchId}`).subscribe({
      next: (res) => {
        this.batch = res?.data || null;
        this.loadingBatch = false;
        this.notFound = false;
      },
      error: (err) => {
        this.loadingBatch = false;
        this.batch = null;
        this.notFound = err?.status === 404;
        this.loadError = err?.error?.message || 'Failed to load the EpixPOS staging batch.';
      }
    });
  }

  loadRows(): void {
    if (!this.batchId) {
      return;
    }

    const params: any = { page: this.rowPage, pageSize: this.rowPageSize };
    if (this.rowSeverity) {
      params.severity = this.rowSeverity;
    }
    if (this.rowSearch.trim()) {
      params.search = this.rowSearch.trim();
    }

    this.loadingRows = true;
    this.http.get<any>(`${this.syncUrl}/${this.batchId}/rows`, { params }).subscribe({
      next: (res) => {
        const data = res?.data;
        this.rows = data?.rows || [];
        this.rowTotal = data?.total || 0;
        this.loadingRows = false;
      },
      error: () => {
        this.rows = [];
        this.rowTotal = 0;
        this.loadingRows = false;
      }
    });
  }

  // ---- filters / pagination -----------------------------------------------
  onRowFilterChange(): void {
    this.rowPage = 1;
    this.loadRows();
  }

  onRowPageChange(newPage: number): void {
    this.rowPage = newPage;
    this.loadRows();
  }

  // ---- commit -------------------------------------------------------------
  get canCommit(): boolean {
    return !!this.batch && this.batch.status === 'STAGED' && !this.committing && !this.deleting;
  }

  commit(): void {
    if (!this.batchId || this.committing) {
      return;
    }

    if (!this.batch || this.batch.status !== 'STAGED') {
      this.commitError = 'Only a STAGED batch can be committed.';
      return;
    }

    if (this.batch.errorCount > 0) {
      this.commitError =
        `Batch #${this.batchId} still has ${this.batch.errorCount} error(s). ` +
        'Fix the data in the POS and push it again.';
      return;
    }

    const confirmed = window.confirm(
      `Commit EpixPOS batch #${this.batchId}?\n\n` +
        `${this.batch.rowCount} row(s) of outlet ${this.batch.outletCode} will be upserted into ` +
        'transaction (syncType EpixPOS). The staging rows stay in epicpos_check_daily for auditing.'
    );

    if (!confirmed) {
      return;
    }

    this.committing = true;
    this.commitError = '';
    this.commitResult = null;

    this.http.post<any>(`${this.syncUrl}/${this.batchId}/commit`, {}).subscribe({
      next: (res) => {
        this.committing = false;
        this.commitResult = res?.data || null;
        this.loadBatch();
      },
      error: (err) => {
        this.committing = false;
        this.commitError =
          err?.error?.message || 'Commit failed. The batch could not be committed. Please try again.';
      }
    });
  }

  // ---- delete -------------------------------------------------------------
  get canDelete(): boolean {
    return !!this.batch && this.batch.status === 'STAGED' && !this.deleting && !this.committing;
  }

  removeBatch(): void {
    if (!this.batchId || this.deleting) {
      return;
    }

    if (!this.batch || this.batch.status !== 'STAGED') {
      this.deleteError = 'Only a STAGED batch can be deleted.';
      return;
    }

    const confirmed = window.confirm(
      `Delete EpixPOS batch #${this.batchId}?\n\n` +
        `${this.batch.rowCount} staged row(s) will be removed from epicpos_check_daily. ` +
        'This cannot be undone.'
    );

    if (!confirmed) {
      return;
    }

    this.deleting = true;
    this.deleteError = '';

    this.http.delete<any>(`${this.syncUrl}/${this.batchId}`).subscribe({
      next: () => {
        this.deleting = false;
        this.router.navigate(['/epicpos']);
      },
      error: (err) => {
        this.deleting = false;
        this.deleteError = err?.error?.message || 'Failed to delete the staging batch.';
      }
    });
  }

  // ---- template helpers ---------------------------------------------------
  get windowLabel(): string {
    const startDate = this.batch?.window?.startDate;
    const endDate = this.batch?.window?.endDate;

    if (!startDate && !endDate) {
      return '-';
    }
    if (!endDate || startDate === endDate) {
      return startDate || endDate;
    }
    return `${startDate || '...'} → ${endDate}`;
  }

  statusClass(status: string | null | undefined): string {
    if (status === 'COMMITTED') {
      return 'bg-success';
    }
    if (status === 'REJECTED') {
      return 'bg-secondary';
    }
    return 'bg-primary';
  }

  severityClass(severity: string | null | undefined): string {
    if (severity === 'ERROR') {
      return 'bg-danger';
    }
    if (severity === 'WARNING') {
      return 'bg-warning text-dark';
    }
    return 'bg-success';
  }
}
