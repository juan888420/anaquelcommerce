import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { httpErrorMessage } from '../../core/http-error-message';
import { PricePipe } from '../../core/price.pipe';
import { CatalogService } from './catalog.service';

@Component({
  selector: 'app-product-detail-page',
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, PricePipe, RouterLink],
  templateUrl: './product-detail-page.html',
  styleUrl: './product-detail-page.scss',
})
export class ProductDetailPage {
  private readonly catalogService = inject(CatalogService);

  /** `:slug` route param, bound by the router. */
  readonly slug = input.required<string>();

  protected readonly product = rxResource({
    params: () => this.slug(),
    stream: ({ params: slug }) => this.catalogService.getProduct(slug),
  });

  protected readonly notFound = computed(() => {
    const error = this.product.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  protected readonly errorMessage = computed(() => {
    const error = this.product.error();
    return error ? httpErrorMessage(error) : null;
  });
}
