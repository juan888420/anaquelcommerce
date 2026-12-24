import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localeEsCo from '@angular/common/locales/es-CO';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../environments/environment';
import { ProductDetail } from './catalog.model';
import { ProductDetailPage } from './product-detail-page';

registerLocaleData(localeEsCo);

const product: ProductDetail = {
  id: 1,
  name: 'Agenda semanal',
  slug: 'agenda-semanal',
  price: 59900,
  imageUrl: null,
  description: 'Agenda con vista semanal.',
  category: { id: 3, name: 'Papelería', slug: 'papeleria' },
};

const productUrl = `${environment.apiUrl}/api/products/agenda-semanal`;

describe('ProductDetailPage', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [{ path: 'products/:slug', component: ProductDetailPage }],
          withComponentInputBinding(),
        ),
        { provide: LOCALE_ID, useValue: 'es-CO' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/products/agenda-semanal');
  });

  afterEach(() => http.verify());

  function view(): HTMLElement {
    return harness.routeNativeElement!;
  }

  function text(selector: string): string | undefined {
    return view().querySelector(selector)?.textContent.replace(/\s/g, ' ').trim();
  }

  it('shows a spinner until the product arrives', async () => {
    expect(view().querySelector('mat-spinner')).not.toBeNull();

    http.expectOne(productUrl).flush(product);
    await harness.fixture.whenStable();
    expect(view().querySelector('mat-spinner')).toBeNull();
  });

  it('shows the product of the URL and a link back to the catalog', async () => {
    http.expectOne(productUrl).flush(product);
    await harness.fixture.whenStable();

    expect(text('h1')).toBe('Agenda semanal');
    expect(text('.category')).toBe('Papelería');
    expect(text('.price')).toBe('$ 59.900');
    expect(text('.description')).toBe('Agenda con vista semanal.');
    expect(view().querySelector('a')!.getAttribute('href')).toBe('/products');
  });

  it('omits the description when the product has none', async () => {
    http.expectOne(productUrl).flush({ ...product, description: null });
    await harness.fixture.whenStable();

    expect(text('h1')).toBe('Agenda semanal');
    expect(view().querySelector('.description')).toBeNull();
  });

  it('says the product does not exist on a 404, without offering a retry', async () => {
    http
      .expectOne(productUrl)
      .flush(
        { title: 'Product not found', status: 404, detail: 'No product with that slug.' },
        { status: 404, statusText: 'Not Found' },
      );
    await harness.fixture.whenStable();

    expect(text('[role=alert]')).toBe('Este producto no existe.');
    expect(view().querySelector('button')).toBeNull();
    expect(view().querySelector('a')!.getAttribute('href')).toBe('/products');
  });

  it('recovers with "Reintentar" after a server error', async () => {
    http
      .expectOne(productUrl)
      .flush(
        { title: 'Database unavailable', status: 503, detail: 'The database is not reachable.' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    await harness.fixture.whenStable();
    expect(text('[role=alert]')).toBe('El servicio no está disponible. Inténtalo más tarde.');

    view().querySelector('button')!.click();
    harness.detectChanges();
    http.expectOne(productUrl).flush(product);
    await harness.fixture.whenStable();

    expect(view().querySelector('[role=alert]')).toBeNull();
    expect(text('h1')).toBe('Agenda semanal');
  });
});
