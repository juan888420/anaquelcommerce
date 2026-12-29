import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../../core/page-response';
import { Category, ProductDetail, ProductFilter, ProductSummary } from './catalog.model';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly productsUrl = `${environment.apiUrl}/api/products`;
  private readonly categoriesUrl = `${environment.apiUrl}/api/categories`;

  /** `page` is zero-based, as in the API. */
  listProducts(
    page: number,
    size: number,
    { text, category }: ProductFilter = {},
  ): Observable<PageResponse<ProductSummary>> {
    return this.http.get<PageResponse<ProductSummary>>(this.productsUrl, {
      params: { page, size, ...(text && { q: text }), ...(category && { category }) },
    });
  }

  listCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(this.categoriesUrl);
  }

  getProduct(slug: string): Observable<ProductDetail> {
    // The slug comes from the address bar: encoding keeps it inside a single path segment.
    return this.http.get<ProductDetail>(`${this.productsUrl}/${encodeURIComponent(slug)}`);
  }
}
