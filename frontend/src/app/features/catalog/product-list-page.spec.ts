import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localeEsCo from '@angular/common/locales/es-CO';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../../core/page-response';
import { ProductSummary } from './catalog.model';
import { ProductListPage } from './product-list-page';

registerLocaleData(localeEsCo);

const product: ProductSummary = {
  id: 1,
  name: 'Agenda semanal',
  slug: 'agenda-semanal',
  price: 59900,
  imageUrl: null,
  category: { id: 3, name: 'Papelería', slug: 'papeleria' },
};

function pageOf(content: ProductSummary[], page = 0): PageResponse<ProductSummary> {
  return { content, page, size: 12, totalElements: 30, totalPages: 3 };
}

function urlOf(page: number): string {
  return `${environment.apiUrl}/api/products?page=${page}&size=12`;
}

describe('ProductListPage', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [{ path: 'products', component: ProductListPage }],
          withComponentInputBinding(),
        ),
        { provide: LOCALE_ID, useValue: 'es-CO' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  function view(): HTMLElement {
    return harness.routeNativeElement!;
  }

  function button(label: string): HTMLButtonElement {
    return Array.from(view().querySelectorAll('button')).find(
      (b) => b.textContent.trim() === label,
    )!;
  }

  function range(): string {
    return view().querySelector('app-pager [role=status]')!.textContent;
  }

  it('shows a spinner until the products arrive', async () => {
    await harness.navigateByUrl('/products');
    expect(view().querySelector('mat-spinner')).not.toBeNull();
    expect(range()).toBe('');

    http.expectOne(urlOf(0)).flush(pageOf([product]));
    await harness.fixture.whenStable();
    expect(view().querySelector('mat-spinner')).toBeNull();
  });

  it('shows each product with its category, price in pesos and link to the detail', async () => {
    await harness.navigateByUrl('/products');
    http.expectOne(urlOf(0)).flush(pageOf([product]));
    await harness.fixture.whenStable();

    const card = view().querySelector('mat-card')!;
    expect(card.textContent).toContain('Papelería');
    expect(card.querySelector('.price')!.textContent.replace(/\s/g, ' ')).toBe('$ 59.900');
    const link = card.querySelector('a')!;
    expect(link.textContent).toBe('Agenda semanal');
    expect(link.getAttribute('href')).toBe('/products/agenda-semanal');
  });

  it('requests the page of the URL, converted to the zero-based page of the API', async () => {
    await harness.navigateByUrl('/products?page=3');
    http.expectOne(urlOf(2)).flush(pageOf([product], 2));
  });

  it.each(['abc', '0', '-1', '1.5', '99999999999'])(
    'requests the first page when the URL has page=%s',
    async (page) => {
      await harness.navigateByUrl(`/products?page=${page}`);
      http.expectOne(urlOf(0)).flush(pageOf([product]));
    },
  );

  it('changes the URL and keeps the total and the focus while the next page loads', async () => {
    await harness.navigateByUrl('/products');
    http.expectOne(urlOf(0)).flush(pageOf([product]));
    await harness.fixture.whenStable();

    button('Siguiente').focus();
    button('Siguiente').click();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/products?page=2'));
    harness.detectChanges();

    expect(view().querySelector('mat-spinner')).not.toBeNull();
    expect(range()).toBe('13 a 24 de 30');
    expect(document.activeElement).toBe(button('Siguiente'));
    http.expectOne(urlOf(1)).flush(pageOf([product], 1));
  });

  it('cancels the pending request when the page changes again', async () => {
    await harness.navigateByUrl('/products?page=2');
    const pending = http.expectOne(urlOf(1));

    await harness.navigateByUrl('/products?page=3');

    expect(pending.cancelled).toBe(true);
    http.expectOne(urlOf(2)).flush(pageOf([product], 2));
  });

  it('offers the first page when the requested one is out of range', async () => {
    await harness.navigateByUrl('/products?page=99');
    http.expectOne(urlOf(98)).flush(pageOf([], 98));
    await harness.fixture.whenStable();

    expect(view().textContent).toContain('No hay productos en esta página.');
    expect(view().querySelector('a')!.getAttribute('href')).toBe('/products');
    expect(range()).toBe('0 de 30');
  });

  it('says the catalog is empty when there are no products', async () => {
    await harness.navigateByUrl('/products');
    http.expectOne(urlOf(0)).flush({ ...pageOf([]), totalElements: 0, totalPages: 0 });
    await harness.fixture.whenStable();

    expect(view().textContent).toContain('Todavía no hay productos en el catálogo.');
    expect(range()).toBe('0 de 0');
  });

  it('shows the detail of a client error', async () => {
    await harness.navigateByUrl('/products');
    http
      .expectOne(urlOf(0))
      .flush(
        { title: 'Bad Request', status: 400, detail: 'Parámetro inválido.' },
        { status: 400, statusText: 'Bad Request' },
      );
    await harness.fixture.whenStable();

    expect(view().querySelector('[role=alert]')!.textContent).toBe('Parámetro inválido.');
  });

  it('hides the detail of a server error', async () => {
    await harness.navigateByUrl('/products');
    http
      .expectOne(urlOf(0))
      .flush(
        { title: 'Database unavailable', status: 503, detail: 'The database is not reachable.' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    await harness.fixture.whenStable();

    expect(view().querySelector('[role=alert]')!.textContent).toBe(
      'El servicio no está disponible. Inténtalo más tarde.',
    );
  });

  it('recovers with "Reintentar" after the backend was unreachable', async () => {
    await harness.navigateByUrl('/products');
    http.expectOne(urlOf(0)).error(new ProgressEvent('error'));
    await harness.fixture.whenStable();
    expect(view().querySelector('[role=alert]')!.textContent).toBe(
      'No se puede contactar con el servidor.',
    );

    button('Reintentar').click();
    harness.detectChanges();
    http.expectOne(urlOf(0)).flush(pageOf([product]));
    await harness.fixture.whenStable();

    expect(view().querySelector('[role=alert]')).toBeNull();
    expect(view().textContent).toContain('Agenda semanal');
  });
});
