import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { httpErrorMessage } from '../../core/http-error-message';
import { PricePipe } from '../../core/price.pipe';
import { CatalogService } from './catalog.service';
import { Pager } from './pager';

const PAGE_SIZE = 12;

@Component({
  selector: 'app-product-list-page',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    Pager,
    PricePipe,
    RouterLink,
  ],
  templateUrl: './product-list-page.html',
  styleUrl: './product-list-page.scss',
})
export class ProductListPage {
  private readonly catalogService = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** `?page=` query param, one-based. Bound by the router; undefined when absent. */
  readonly page = input<string>();

  protected readonly pageSize = PAGE_SIZE;
  /** Zero-based, as the API and the pager expect. */
  protected readonly pageIndex = computed(() => toPageIndex(this.page()));

  protected readonly products = rxResource({
    params: () => this.pageIndex(),
    stream: ({ params: pageIndex }) => this.catalogService.listProducts(pageIndex, PAGE_SIZE),
  });

  protected readonly errorMessage = computed(() => {
    const error = this.products.error();
    return error ? httpErrorMessage(error) : null;
  });

  /**
   * Undefined until the first page arrives. Keeps the last known total while another page loads, so
   * the pager does not lose its range and its buttons on every page change.
   */
  protected readonly total = linkedSignal<number | undefined, number | undefined>({
    source: () => (this.products.hasValue() ? this.products.value().totalElements : undefined),
    computation: (total, previous) => total ?? previous?.value,
  });

  protected goToPage(pageIndex: number): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: pageIndex + 1 },
      queryParamsHandling: 'merge',
    });
  }
}

/** Anything that is not a positive integer of up to 6 digits falls back to the first page. */
function toPageIndex(page: string | undefined): number {
  return page && /^[1-9]\d{0,5}$/.test(page) ? Number(page) - 1 : 0;
}
