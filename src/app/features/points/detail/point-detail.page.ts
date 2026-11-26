import { Component, OnInit, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIf, DecimalPipe, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

/**
 * Detail of a single `points` row, joined with its transaction, member,
 * merchant and tier labels.
 * REST API: GET /api/admin/points/:id
 */
@Component({
  selector: 'app-point-detail',
  standalone: true,
  imports: [RouterLink, NgIf, DecimalPipe, DatePipe],
  templateUrl: './point-detail.page.html'
})
export class PointDetailPage implements OnInit {
  @Input() id!: string;
  history = history;

  point: any = null;
  loading = false;
  loadError = '';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loading = true;
    this.loadError = '';

    this.http.get<any>(`${environment.apiBaseUrl}/admin/points/${this.id}`).subscribe({
      next: (res) => { this.point = res.data; this.loading = false; },
      error: (err) => {
        this.point = null;
        this.loading = false;
        this.loadError = err?.error?.message || 'Failed to load the point entry.';
      }
    });
  }
}
