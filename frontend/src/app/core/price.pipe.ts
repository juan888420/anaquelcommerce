import { formatCurrency } from '@angular/common';
import { inject, LOCALE_ID, Pipe, PipeTransform } from '@angular/core';

/** Formats a price in Colombian pesos. Angular gives COP two decimals by default; the store shows none. */
@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  private readonly locale = inject(LOCALE_ID);

  transform(value: number): string {
    return formatCurrency(value, this.locale, '$', 'COP', '1.0-0');
  }
}
