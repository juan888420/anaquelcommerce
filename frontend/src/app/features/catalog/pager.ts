import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

/**
 * Previous/next pager. Used instead of `mat-paginator`, which adds about 260 kB to the bundle
 * because it always imports its page size selector, even when hidden.
 */
@Component({
  selector: 'app-pager',
  imports: [MatButtonModule],
  templateUrl: './pager.html',
  styleUrl: './pager.scss',
})
export class Pager {
  /** Zero-based. */
  readonly pageIndex = input.required<number>();
  readonly pageSize = input.required<number>();
  /** Total number of items; undefined while it is unknown. */
  readonly total = input.required<number | undefined>();
  /** Emits the zero-based index of the requested page. */
  readonly pageChange = output<number>();

  private readonly lastIndex = computed(() =>
    Math.max(Math.ceil((this.total() ?? 0) / this.pageSize()) - 1, 0),
  );

  protected readonly hasPrevious = computed(() => !!this.total() && this.pageIndex() > 0);
  protected readonly hasNext = computed(() => this.pageIndex() < this.lastIndex());

  protected readonly range = computed(() => {
    const total = this.total();
    if (total === undefined) {
      return '';
    }
    const start = this.pageIndex() * this.pageSize() + 1;
    if (start > total) {
      return `0 de ${total}`;
    }
    return `${start} a ${Math.min(start + this.pageSize() - 1, total)} de ${total}`;
  });

  // The buttons stay focusable when disabled, so the handlers must check the limits themselves.
  protected previous(): void {
    if (this.hasPrevious()) {
      // From a page beyond the end, go straight to the last one that has items.
      this.pageChange.emit(Math.min(this.pageIndex() - 1, this.lastIndex()));
    }
  }

  protected next(): void {
    if (this.hasNext()) {
      this.pageChange.emit(this.pageIndex() + 1);
    }
  }
}
