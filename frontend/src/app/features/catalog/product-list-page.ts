import { Component, computed, DestroyRef, inject, input, linkedSignal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, NavigationEnd, Params, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error-message';
import { PricePipe } from '../../core/price.pipe';
import { ProductFilter } from './catalog.model';
import { CatalogService } from './catalog.service';
import { Pager } from './pager';
import { MAX_SEARCH_LENGTH, ProductFilters } from './product-filters';

const PAGE_SIZE = 12;

/** The router binds an absent query param as undefined and a repeated one (`?q=a&q=b`) as an array. */
type QueryParam = string | string[] | undefined;

@Component({
  selector: 'app-product-list-page',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    Pager,
    PricePipe,
    ProductFilters,
    RouterLink,
  ],
  templateUrl: './product-list-page.html',
  styleUrl: './product-list-page.scss',
})
export class ProductListPage {
  private readonly catalogService = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  /** `?page=` query param, one-based. */
  readonly page = input<QueryParam>();
  /** `?q=` query param: text to search. */
  readonly q = input<QueryParam>();
  /** `?category=` query param: category slug. */
  readonly category = input<QueryParam>();

  protected readonly pageSize = PAGE_SIZE;
  /** Zero-based, as the API and the pager expect. */
  protected readonly pageIndex = computed(() => toPageIndex(this.page()));

  protected readonly text = computed(() =>
    singleValue(this.q()).trim().slice(0, MAX_SEARCH_LENGTH),
  );
  protected readonly categorySlug = computed(() => singleValue(this.category()).trim());

  /** Keeps the same reference until a filter really changes; `total` relies on it. */
  private readonly filter = computed<ProductFilter>(() => ({
    text: this.text(),
    category: this.categorySlug(),
  }));
  protected readonly hasFilter = computed(() => !!this.text() || !!this.categorySlug());

  protected readonly products = rxResource({
    params: () => ({ pageIndex: this.pageIndex(), filter: this.filter() }),
    stream: ({ params: { pageIndex, filter } }) =>
      this.catalogService.listProducts(pageIndex, PAGE_SIZE, filter),
  });

  protected readonly errorMessage = computed(() => {
    const error = this.products.error();
    return error ? httpErrorMessage(error) : null;
  });

  /**
   * Undefined until the first page arrives. Keeps the last known total while another page of the same
   * filter loads, so the pager does not lose its range and its buttons on every page change. A new
   * filter clears it: the old total says nothing about the new results.
   */
  protected readonly total = linkedSignal<
    { filter: ProductFilter; total: number | undefined },
    number | undefined
  >({
    source: () => ({
      filter: this.filter(),
      total: this.products.hasValue() ? this.products.value().totalElements : undefined,
    }),
    computation: ({ filter, total }, previous) =>
      total ?? (previous?.source.filter === filter ? previous.value : undefined),
  });

  protected search(text: string): void {
    // null removes the param. The page belongs to the previous results, so it goes too.
    this.updateQueryParams({ q: text || null, page: null });
  }

  protected goToPage(pageIndex: number): void {
    this.updateQueryParams({ page: pageIndex + 1 });
  }

  /**
   * For links that disappear once followed: without this, keyboard and screen reader users would lose
   * their place in the page.
   */
  protected focusAfterNavigation(event: MouseEvent, target: HTMLElement): void {
    // With a modifier key the link opens elsewhere: this page does not navigate and the link stays.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    this.router.events
      .pipe(
        first((routerEvent) => routerEvent instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => target.focus());
  }

  /** Changes the given query params and keeps the rest. */
  private updateQueryParams(queryParams: Params): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }
}

/** A repeated param is ambiguous, so it counts as absent. */
function singleValue(param: QueryParam): string {
  return typeof param === 'string' ? param : '';
}

/** Anything that is not a positive integer of up to 6 digits falls back to the first page. */
function toPageIndex(param: QueryParam): number {
  const page = singleValue(param);
  return /^[1-9]\d{0,5}$/.test(page) ? Number(page) - 1 : 0;
}
