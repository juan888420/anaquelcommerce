import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../../core/page-response';
import { ProductDetail, ProductSummary } from './catalog.model';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly productsUrl = `${environment.apiUrl}/api/products`;

  /** `page` is zero-based, as in the API. */
  listProducts(page: number, size: number): Observable<PageResponse<ProductSummary>> {
    return this.http.get<PageResponse<ProductSummary>>(this.productsUrl, {
      params: { page, size },
    });
  }

  getProduct(slug: string): Observable<ProductDetail> {
    // The slug comes from the address bar: encoding keeps it inside a single path segment.
    return this.http.get<ProductDetail>(`${this.productsUrl}/${encodeURIComponent(slug)}`);
  }
}
