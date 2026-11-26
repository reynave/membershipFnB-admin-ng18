import { DecimalPipe, NgClass, NgFor, NgIf } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { environment } from '../../../../environments/environment';

/** Display labels for the dataset codes returned by the server. */
const DATASET_LABELS: Record<string, string> = {
  DAILY_CHECK: 'Daily check (POS)',
  MEMBER_PROFILE: 'Member profile',
  MEMBER_CLASS: 'Member class',
  SALES: 'Sales / receipt',
  UNKNOWN: 'Unknown dataset'
};

function datasetLabel(dataset: string | null | undefined): string {
  return (dataset && DATASET_LABELS[dataset]) || DATASET_LABELS['UNKNOWN'];
}


/**
 * Step 2 of the Igourmate DBF import: inspect one staging batch and commit it.
 *
 * REST API (implemented in server/src/modules/import/igourmete.service.js):
 *   GET  /api/admin/imports/igourmete/:batchId            batch header + column schema
 *   GET  /api/admin/imports/igourmete/:batchId/rows       ?page=&pageSize=&severity=&search=
 *   POST /api/admin/imports/igourmete/:batchId/commit     mark the batch COMMITTED
 */
@Component({
  selector: 'app-igourmete-batch-page',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DecimalPipe, FormsModule, RouterLink, NgbPaginationModule],
  templateUrl: './igourmete-batch.page.html'
})
export class IgourmeteBatchPage implements OnInit {
  private readonly importUrl = `${environment.apiBaseUrl}/admin/imports/igourmete`;

  batchId: number | null = null;

  // ---- batch state ---------------------------------------------------------
  batch: any | null = null;
  columns: any[] = [];
  loadingBatch = false;
  loadError = '';
  notFound = false;

  activeTab: 'rows' | 'schema' = 'rows';

  // ---- staged row state ----------------------------------------------------
  rows: any[] = [];
  rowTotal = 0;
  rowPage = 1;
  rowPageSize = 50;
  rowSeverity = '';
  rowSearch = '';
  loadingRows = false;

  pageSizeOptions = [10, 25, 50, 100, 200];

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('batchId'));

      if (!Number.isInteger(id) || id <= 0) {
        this.router.navigate(['/igourmete']);
        return;
      }

      this.batchId = id;
      this.batch = null;
      this.columns = [];
      this.loadError = '';
      this.notFound = false;
      this.activeTab = 'rows';

      this.rows = [];
      this.rowTotal = 0;
      this.rowPage = 1;
      this.rowSeverity = '';
      this.rowSearch = '';

      this.committing = false;
      this.commitError = '';
      this.commitResult = null;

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
    this.http.get<any>(`${this.importUrl}/${this.batchId}`).subscribe({
      next: (res) => {
        const data = res?.data || null;
        this.batch = data;
        this.columns = data?.columns || [];
        this.loadingBatch = false;
        this.notFound = false;
      },
      error: (err) => {
        this.loadingBatch = false;
        this.batch = null;
        this.notFound = err?.status === 404;
        this.loadError = err?.error?.message || 'Failed to load the Igourmate staging batch.';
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
    this.http.get<any>(`${this.importUrl}/${this.batchId}/rows`, { params }).subscribe({
      next: (res) => {
        const data = res?.data;
        this.rows = data?.rows || [];
        this.rowTotal = data?.total || 0;
        if (data?.columns?.length) {
          this.columns = data.columns;
        }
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

  setTab(tab: 'rows' | 'schema'): void {
    this.activeTab = tab;
  }

  // ---- commit -------------------------------------------------------------
  committing = false;
  commitError = '';
  commitResult: any | null = null;

  get canCommit(): boolean {
    return !!this.batch && this.batch.status === 'STAGED' && !this.committing;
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
        'Fix the source file and upload it again.';
      return;
    }

    const confirmed = window.confirm(
      `Commit Igourmate batch #${this.batchId}?\n\n` +
        `${this.batch.rowCount} staged row(s) of ${this.datasetName} will be marked as committed. ` +
        'The rows stay in dbf_igourmete_daily with this batch id for auditing.'
    );

    if (!confirmed) {
      return;
    }

    this.committing = true;
    this.commitError = '';
    this.commitResult = null;

    this.http.post<any>(`${this.importUrl}/${this.batchId}/commit`, {}).subscribe({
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

  // ---- template helpers ---------------------------------------------------
  get datasetName(): string {
    return this.batch?.datasetLabel || datasetLabel(this.batch?.dataset);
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
