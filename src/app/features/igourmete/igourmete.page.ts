import { DecimalPipe, NgClass, NgFor, NgIf } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { environment } from '../../../environments/environment';

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.dbf'];

/**
 * Step 1 of the Igourmate DBF import.
 *
 * The page only collects the .dbf file and hands it to the staging REST API —
 * no DBF parsing happens in the browser. Everything shown on
 * `/igourmete/:batchId` is rendered from data returned by the server.
 *
 * REST API (see server/AI-agent/igourmate-dbf-import.md):
 *   POST /api/admin/imports/igourmete   multipart: file, encoding, override
 *   GET  /api/admin/imports/igourmete   ?page=&pageSize=&status=&search=
 */
@Component({
  selector: 'app-igourmete-page',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DecimalPipe, FormsModule, NgbPaginationModule],
  templateUrl: './igourmete.page.html'
})
export class IgourmetePage implements OnInit {
  private readonly importUrl = `${environment.apiBaseUrl}/admin/imports/igourmete`;

  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  file: File | null = null;
  dragOver = false;
  uploading = false;
  uploadError = '';
  override = false;

  encoding = 'auto';
  encodingOptions = [
    { value: 'auto', label: 'Auto (DBF language driver)' },
    { value: 'windows-1252', label: 'Windows-1252 / ANSI (default)' },
    { value: 'iso-8859-1', label: 'ISO-8859-1 (Latin-1)' },
    { value: 'windows-1250', label: 'Windows-1250 (Central Europe)' },
    { value: 'windows-1251', label: 'Windows-1251 (Cyrillic)' },
    { value: 'ibm866', label: 'IBM866 (Cyrillic DOS)' },
    { value: 'utf-8', label: 'UTF-8' }
  ];

  // ---- staging batch list --------------------------------------------------
  batches: any[] = [];
  batchTotal = 0;
  batchPage = 1;
  batchPageSize = 10;
  batchStatus = '';
  batchSearch = '';
  loadingBatches = false;
  batchListError = '';
  pageSizeOptions = [10, 25, 50, 100, 200];

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {
    this.loadBatches();
  }

  // ---- template helpers ----------------------------------------------------
  get maxFileSizeMb(): number {
    return MAX_FILE_SIZE_BYTES / (1024 * 1024);
  }

  get canUpload(): boolean {
    return !!this.file && !this.uploading;
  }

  // ---- file selection ------------------------------------------------------
  onFileInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.setFile(input.files && input.files.length ? input.files[0] : null);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.dragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver = false;

    if (this.uploading) {
      return;
    }

    const file = event.dataTransfer?.files && event.dataTransfer.files.length
      ? event.dataTransfer.files[0]
      : null;
    this.setFile(file);
  }

  clearFile(): void {
    this.file = null;
    this.uploadError = '';

    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

  showApi : boolean = false;

  showApiEndpoints(){
    this.showApi = !this.showApi;
  }
  private setFile(file: File | null): void {
    this.clearFile();

    if (!file) {
      return;
    }

    const name = file.name.toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((extension) => name.endsWith(extension))) {
      this.uploadError = 'Only .dbf files are supported.';
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      this.uploadError = `The file is larger than ${this.maxFileSizeMb} MB.`;
      return;
    }

    if (file.size === 0) {
      this.uploadError = 'The selected file is empty.';
      return;
    }

    this.file = file;
  }

  // ---- upload to staging ---------------------------------------------------
  upload(): void {
    if (!this.canUpload || !this.file) {
      return;
    }

    const form = new FormData();
    // Force a DBF-specific part type. Browsers otherwise copy the multipart
    // Content-Type from the OS file association (registry `Content Type` for
    // `.dbf`), which falls back to `text/plain` on machines without a dBASE /
    // FoxPro association. Keeping it explicit makes every client behave alike.
    const payload = new Blob([this.file], { type: 'application/x-dbf' });
    form.append('file', payload, this.file.name);
    if (this.encoding !== 'auto') {
      form.append('encoding', this.encoding);
    }
    if (this.override) {
      form.append('override', '1');
    }

    this.uploading = true;
    this.uploadError = '';

    this.http.post<any>(this.importUrl, form).subscribe({
      next: (res) => {
        this.uploading = false;

        const createdId = res?.data?.batchId;
        if (!createdId) {
          this.uploadError = 'The upload succeeded but no batch id was returned.';
          return;
        }

        this.clearFile();
        this.router.navigate(['/igourmete', Number(createdId)]);
      },
      error: (err) => {
        this.uploading = false;
        this.uploadError =
          err?.error?.message || 'Upload failed. Please check the DBF file and try again.';
      }
    });
  }

  // ---- staging batch list --------------------------------------------------
  loadBatches(): void {
    const params: any = { page: this.batchPage, pageSize: this.batchPageSize };
    if (this.batchStatus) {
      params.status = this.batchStatus;
    }
    if (this.batchSearch.trim()) {
      params.search = this.batchSearch.trim();
    }

    this.loadingBatches = true;
    this.batchListError = '';

    this.http.get<any>(this.importUrl, { params }).subscribe({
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
          err?.error?.message || 'Failed to load the Igourmate staging batches.';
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

  openBatch(batchId: number): void {
    this.router.navigate(['/igourmete', batchId]);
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
}

