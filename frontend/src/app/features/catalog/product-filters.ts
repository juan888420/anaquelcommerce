import { Component, inject, input, output } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { CatalogService } from './catalog.service';

/** Same limit as the `q` parameter of the API, which answers 400 to longer texts. */
export const MAX_SEARCH_LENGTH = 100;

/**
 * Search box and category links of the product list. The categories are plain links that change the
 * URL by themselves; a search is emitted and the page decides how to navigate.
 */
@Component({
  selector: 'app-product-filters',
  imports: [MatButtonModule, RouterLink],
  templateUrl: './product-filters.html',
  styleUrl: './product-filters.scss',
})
export class ProductFilters {
  private readonly catalogService = inject(CatalogService);

  /** Text of the current search; empty when there is none. */
  readonly text = input.required<string>();
  /** Slug of the selected category; empty when there is none. */
  readonly category = input.required<string>();
  /**
   * Emits the trimmed text when the form is submitted. Not named `search`: browsers fire a native
   * event with that name from search inputs, and it bubbles.
   */
  readonly searchSubmit = output<string>();

  protected readonly maxLength = MAX_SEARCH_LENGTH;
  protected readonly categories = rxResource({
    stream: () => this.catalogService.listCategories(),
  });

  protected submit(event: Event, text: string): void {
    // Without this the browser would submit the form itself and reload the application.
    event.preventDefault();
    this.searchSubmit.emit(text.trim());
  }
}
