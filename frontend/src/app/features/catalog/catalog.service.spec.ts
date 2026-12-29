import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../../core/page-response';
import { Category, ProductDetail, ProductFilter, ProductSummary } from './catalog.model';
import { CatalogService } from './catalog.service';

const productsUrl = `${environment.apiUrl}/api/products`;

const product: ProductDetail = {
  id: 1,
  name: 'Agenda semanal',
  slug: 'agenda-semanal',
  price: 59900,
  imageUrl: null,
  description: 'Agenda con vista semanal.',
  category: { id: 3, name: 'Papelería', slug: 'papeleria' },
};

describe('CatalogService', () => {
  let service: CatalogService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CatalogService);
    http = TestBed.inject(HttpTestingController);
  });

  // Fails if the service sent a request that the test did not expect.
  afterEach(() => http.verify());

  it('requests a page of products with its page and size', async () => {
    const response: PageResponse<ProductSummary> = {
      content: [product],
      page: 2,
      size: 12,
      totalElements: 25,
      totalPages: 3,
    };

    const result = firstValueFrom(service.listProducts(2, 12));
    const request = http.expectOne({ method: 'GET', url: `${productsUrl}?page=2&size=12` });
    request.flush(response);

    expect(await result).toEqual(response);
  });

  it.each<{ filter: ProductFilter; query: string }>([
    { filter: { text: 'java' }, query: '&q=java' },
    { filter: { category: 'libros' }, query: '&category=libros' },
    { filter: { text: 'java', category: 'libros' }, query: '&q=java&category=libros' },
    { filter: { text: '', category: '' }, query: '' },
    // Unencoded, "&" would start another parameter and the backend would read "+" as a space.
    { filter: { text: 'c++ & sql' }, query: '&q=c%2B%2B%20%26%20sql' },
  ])('requests the products that match $filter', ({ filter, query }) => {
    service.listProducts(0, 12, filter).subscribe();

    http.expectOne({ method: 'GET', url: `${productsUrl}?page=0&size=12${query}` });
  });

  it('requests the categories', async () => {
    const categories: Category[] = [{ id: 3, name: 'Papelería', slug: 'papeleria' }];

    const result = firstValueFrom(service.listCategories());
    http
      .expectOne({ method: 'GET', url: `${environment.apiUrl}/api/categories` })
      .flush(categories);

    expect(await result).toEqual(categories);
  });

  it('requests a product by its slug', async () => {
    const result = firstValueFrom(service.getProduct('agenda-semanal'));
    http.expectOne({ method: 'GET', url: `${productsUrl}/agenda-semanal` }).flush(product);

    expect(await result).toEqual(product);
  });

  it('encodes the slug so it cannot change the requested path', async () => {
    const result = firstValueFrom(service.getProduct('../categories?x=1'));
    http.expectOne(`${productsUrl}/..%2Fcategories%3Fx%3D1`).flush(product);

    expect(await result).toEqual(product);
  });
});
