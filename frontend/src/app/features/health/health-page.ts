import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ProblemDetail } from '../../core/problem-detail';
import { HealthResponse } from './health.model';
import { HealthService } from './health.service';

@Component({
  selector: 'app-health-page',
  imports: [DatePipe, MatButtonModule, MatCardModule, MatProgressSpinnerModule],
  templateUrl: './health-page.html',
  styleUrl: './health-page.scss',
})
export class HealthPage implements OnInit {
  private readonly healthService = inject(HealthService);

  protected readonly loading = signal(true);
  protected readonly health = signal<HealthResponse | null>(null);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.healthService.getHealth().subscribe({
      next: (health) => {
        this.health.set(health);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.health.set(null);
        this.error.set(toErrorMessage(err));
        this.loading.set(false);
      },
    });
  }
}

function toErrorMessage(err: HttpErrorResponse): string {
  if (err.status === 0) {
    return 'No se puede contactar con el backend.';
  }
  const problem = err.error as Partial<ProblemDetail> | null;
  return problem?.detail ?? `Error ${err.status}`;
}
