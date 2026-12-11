import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { environment } from '../../../../environments/environment';

const MAX_IMPORT_FILE_SIZE_BYTES = 20 * 1024 * 1024;

@Component({
  selector: 'app-members-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, NgbPaginationModule],
  templateUrl: './members-list.page.html'
})
export class MembersListPage implements OnInit {
  members: any[] = [];
  total    = 0;
  page     = 1;
  pageSize = 20;
  search   = '';
  filterTier = '';
  loading  = false;
  tiers: any[] = [];

  // ---- upload Member.dbf -> langsung ke tabel members (tanpa staging) --------
  // REST API: POST {apiBaseUrl}/admin/members/import-dbf  (multipart: file, encoding, dryRun)
  @ViewChild('importInput') importInput?: ElementRef<HTMLInputElement>;

  readonly importUrl = `${environment.apiBaseUrl}/admin/members/import-dbf`;
  showImport = false;
  importFile: File | null = null;
  importDragOver = false;
  importing = false;
  importError = '';
  importResult: any = null;
  previewOnly = false;
  importEncoding = 'auto';
  encodingOptions = [
    { value: 'auto', label: 'Auto (DBF language driver)' },
    { value: 'windows-1252', label: 'Windows-1252 / ANSI (default)' },
    { value: 'iso-8859-1', label: 'ISO-8859-1 (Latin-1)' },
    { value: 'windows-1250', label: 'Windows-1250 (Central Europe)' },
    { value: 'windows-1251', label: 'Windows-1251 (Cyrillic)' },
    { value: 'utf-8', label: 'UTF-8' }
  ];

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    // Daftar tier hanya untuk opsi filter.
    this.loadTiers();

    // Sengaja tidak memuat member di awal: tabel dibiarkan kosong sampai admin
    // mengisi keyword (nama / email / ID / phone) atau memilih tier.
  }

  loadTiers(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/admin/tiers`).subscribe({
      next: (res) => { this.tiers = res.data || []; },
      error: ()    => { this.tiers = []; }
    });
  }

  load(): void {
    const keyword = (this.search || '').trim();

    // Tanpa keyword dan tanpa filter tier -> jangan query, tabel kosong.
    if (!keyword && !this.filterTier) {
      this.members = [];
      this.total   = 0;
      this.loading = false;
      return;
    }

    this.loading = true;
    const params: any = { page: this.page, pageSize: this.pageSize };
    if (keyword)         params['search'] = keyword;
    if (this.filterTier) params['tierId'] = this.filterTier;

    this.http.get<any>(`${environment.apiBaseUrl}/admin/members`, { params }).subscribe({
      next: (res) => {
        this.members = res.data.rows;
        this.total   = res.data.total;
        this.loading = false;
      },
      error: () => { this.members = []; this.total = 0; this.loading = false; }
    });
  }

  onSearch(): void  { this.page = 1; this.load(); }
  onPageChange(): void { this.load(); }
  onFilterChange(): void { this.page = 1; this.load(); }

  resetFilters(): void {
    this.search     = '';
    this.filterTier = '';
    this.page       = 1;
    this.members    = [];
    this.total      = 0;
    this.loading    = false;
  }

  tierBadge(tier: string): string {
    const map: any = {
      blue: 'badge bg-primary', silver: 'badge bg-secondary',
      gold: 'badge bg-warning text-dark', platinum: 'badge bg-info text-dark',
    };
    return map[tier] || 'badge bg-light text-dark border';
  }

  // ---- import panel -------------------------------------------------------
  get importMaxMb(): number {
    return MAX_IMPORT_FILE_SIZE_BYTES / (1024 * 1024);
  }

  get canImport(): boolean {
    return !!this.importFile && !this.importing;
  }

  toggleImport(): void {
    this.showImport = !this.showImport;
    if (!this.showImport) {
      this.clearImportFile();
    }
  }

  onImportFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.setImportFile(input.files && input.files.length ? input.files[0] : null);
    input.value = '';
  }

  onImportDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.importing) {
      this.importDragOver = true;
    }
  }

  onImportDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.importDragOver = false;
  }

  onImportDrop(event: DragEvent): void {
    event.preventDefault();
    this.importDragOver = false;
    if (this.importing) {
      return;
    }
    const file = event.dataTransfer?.files && event.dataTransfer.files.length
      ? event.dataTransfer.files[0]
      : null;
    this.setImportFile(file);
  }

  clearImportFile(): void {
    this.importFile = null;
    this.importError = '';
    this.importResult = null;
    if (this.importInput) {
      this.importInput.nativeElement.value = '';
    }
  }

  private setImportFile(file: File | null): void {
    this.clearImportFile();

    if (!file) {
      return;
    }

    if (!file.name.toLowerCase().endsWith('.dbf')) {
      this.importError = 'Pilih file .dbf (mis. Member.dbf).';
      return;
    }

    if (file.size === 0) {
      this.importError = 'File yang dipilih kosong.';
      return;
    }

    if (file.size > MAX_IMPORT_FILE_SIZE_BYTES) {
      this.importError = `Ukuran file melebihi ${this.importMaxMb} MB.`;
      return;
    }

    this.importFile = file;
  }

  uploadImport(): void {
    if (!this.canImport || !this.importFile) {
      return;
    }

    const form = new FormData();
    // Paksa part type khusus DBF (hindari `text/plain` dari asosiasi OS).
    const payload = new Blob([this.importFile], { type: 'application/x-dbf' });
    form.append('file', payload, this.importFile.name);
    form.append('encoding', this.importEncoding);
    if (this.previewOnly) {
      form.append('dryRun', '1');
    }

    this.importing = true;
    this.importError = '';
    this.importResult = null;

    this.http.post<any>(this.importUrl, form).subscribe({
      next: (res) => {
        this.importing = false;
        this.importResult = res?.data || null;

        if (!this.previewOnly) {
          // Data sudah masuk; reset file dan refresh daftar member.
          this.importFile = null;
          if (this.importInput) {
            this.importInput.nativeElement.value = '';
          }
          this.page = 1;
          this.load();
        }
      },
      error: (err) => {
        this.importing = false;
        this.importError =
          err?.error?.message || 'Import Member.dbf gagal. Periksa file lalu coba lagi.';
      }
    });
  }

  applyPreview(): void {
    this.previewOnly = false;
    this.uploadImport();
  }

  get mappingRows(): Array<{ logical: string; field: string }> {
    const mapping = this.importResult?.mapping;
    if (!mapping) {
      return [];
    }

    return Object.keys(mapping)
      .filter((logical) => !!mapping[logical])
      .map((logical) => ({ logical, field: mapping[logical] }));
  }

  actionBadge(action: string): string {
    const map: any = {
      insert: 'badge bg-primary',
      update: 'badge bg-success',
      unchanged: 'badge bg-light text-dark border',
      conflict: 'badge bg-danger'
    };
    return map[action] || 'badge bg-secondary';
  }
}


