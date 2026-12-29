import { Location, registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localeEsCo from '@angular/common/locales/es-CO';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../environments/environment';
import { PageResponse } from '../../core/page-response';
import { Category, ProductSummary } from './catalog.model';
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

const categories: Category[] = [
  { id: 1, name: 'Libros', slug: 'libros' },
  { id: 3, name: 'Papelería', slug: 'papeleria' },
];

function pageOf(
  content: ProductSummary[],
  page = 0,
  totalElements = 30,
): PageResponse<ProductSummary> {
  return { content, page, size: 12, totalElements, totalPages: Math.ceil(totalElements / 12) };
}

function urlOf(page: number, filter = ''): string {
  return `${environment.apiUrl}/api/products?page=${page}&size=12${filter}`;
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

  /** Navigates and answers the categories, requested only when the page is created. */
  async function open(url: string): Promise<void> {
    await harness.navigateByUrl(url);
    http
      .match(`${environment.apiUrl}/api/categories`)
      .forEach((request) => request.flush(categories));
  }

  /** Waits for a navigation started by the page itself. */
  async function waitForUrl(url: string): Promise<void> {
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe(url));
    harness.detectChanges();
  }

  function view(): HTMLElement {
    return harness.routeNativeElement!;
  }

  function button(label: string): HTMLButtonElement {
    return Array.from(view().querySelectorAll('button')).find(
      (b) => b.textContent.trim() === label,
    )!;
  }

  function link(label: string): HTMLAnchorElement {
    return Array.from(view().querySelectorAll('a')).find((a) => a.textContent.trim() === label)!;
  }

  function title(): HTMLElement {
    return view().querySelector('h1')!;
  }

  function searchBox(): HTMLInputElement {
    return view().querySelector('input')!;
  }

  function search(text: string): void {
    searchBox().value = text;
    button('Buscar').click();
  }

  function range(): string {
    return view().querySelector('app-pager [role=status]')!.textContent;
  }

  it('shows a spinner until the products arrive', async () => {
    await open('/products');
    expect(view().querySelector('mat-spinner')).not.toBeNull();
    expect(range()).toBe('');

    http.expectOne(urlOf(0)).flush(pageOf([product]));
    await harness.fixture.whenStable();
    expect(view().querySelector('mat-spinner')).toBeNull();
  });

  it('shows each product with its category, price in pesos and link to the detail', async () => {
    await open('/products');
    http.expectOne(urlOf(0)).flush(pageOf([product]));
    await harness.fixture.whenStable();

    const card = view().querySelector('mat-card')!;
    expect(card.textContent).toContain('Papelería');
    expect(card.querySelector('.price')!.textContent.replace(/\s/g, ' ')).toBe('$ 59.900');
    const detailLink = card.querySelector('a')!;
    expect(detailLink.textContent).toBe('Agenda semanal');
    expect(detailLink.getAttribute('href')).toBe('/products/agenda-semanal');
  });

  it('requests the page of the URL, converted to the zero-based page of the API', async () => {
    await open('/products?page=3');
    http.expectOne(urlOf(2)).flush(pageOf([product], 2));
  });

  it.each(['abc', '0', '-1', '1.5', '99999999999'])(
    'requests the first page when the URL has page=%s',
    async (page) => {
      await open(`/products?page=${page}`);
      http.expectOne(urlOf(0)).flush(pageOf([product]));
    },
  );

  it('changes the URL and keeps the total and the focus while the next page loads', async () => {
    await open('/products');
    http.expectOne(urlOf(0)).flush(pageOf([product]));
    await harness.fixture.whenStable();

    button('Siguiente').focus();
    button('Siguiente').click();
    await waitForUrl('/products?page=2');

    expect(view().querySelector('mat-spinner')).not.toBeNull();
    expect(range()).toBe('13 a 24 de 30');
    expect(document.activeElement).toBe(button('Siguiente'));
    http.expectOne(urlOf(1)).flush(pageOf([product], 1));
  });

  it('cancels the pending request when the page changes again', async () => {
    await open('/products?page=2');
    const pending = http.expectOne(urlOf(1));

    await open('/products?page=3');

    expect(pending.cancelled).toBe(true);
    http.expectOne(urlOf(2)).flush(pageOf([product], 2));
  });

  it('offers the first page when the requested one is out of range', async () => {
    await open('/products?page=99');
    http.expectOne(urlOf(98)).flush(pageOf([], 98));
    await harness.fixture.whenStable();

    expect(view().textContent).toContain('No hay productos en esta página.');
    expect(link('Ir a la primera página').getAttribute('href')).toBe('/products');
    expect(range()).toBe('0 de 30');
  });

  it('says the catalog is empty when there are no products', async () => {
    await open('/products');
    http.expectOne(urlOf(0)).flush(pageOf([], 0, 0));
    await harness.fixture.whenStable();

    expect(view().textContent).toContain('Todavía no hay productos en el catálogo.');
    expect(range()).toBe('0 de 0');
  });

  describe('filters', () => {
    it('restores the search, the category and the page from the URL', async () => {
      await open('/products?q=java&category=libros&page=2');
      http.expectOne(urlOf(1, '&q=java&category=libros')).flush(pageOf([product], 1));
      await harness.fixture.whenStable();

      expect(searchBox().value).toBe('java');
      expect(link('Libros').getAttribute('aria-current')).toBe('true');
      expect(range()).toBe('13 a 24 de 30');
    });

    it('searches within the category, from the first page', async () => {
      await open('/products?q=java&category=libros&page=2');
      http.expectOne(urlOf(1, '&q=java&category=libros')).flush(pageOf([product], 1));

      search('sql & c++');
      await waitForUrl('/products?q=sql%20%26%20c%2B%2B&category=libros');
      http.expectOne(urlOf(0, '&q=sql%20%26%20c%2B%2B&category=libros')).flush(pageOf([product]));
    });

    it('removes the search from the URL when the text is empty', async () => {
      await open('/products?q=java&category=libros');
      http.expectOne(urlOf(0, '&q=java&category=libros')).flush(pageOf([product]));

      search('');
      await waitForUrl('/products?category=libros');
      http.expectOne(urlOf(0, '&category=libros')).flush(pageOf([product]));
    });

    it('changes the category, keeping the search and dropping the page', async () => {
      await open('/products?q=java&page=2');
      http.expectOne(urlOf(1, '&q=java')).flush(pageOf([product], 1));
      await harness.fixture.whenStable();

      link('Libros').click();
      await waitForUrl('/products?q=java&category=libros');
      http.expectOne(urlOf(0, '&q=java&category=libros')).flush(pageOf([product]));
    });

    it('keeps the filters and the total when the page changes', async () => {
      await open('/products?q=java&category=libros');
      http.expectOne(urlOf(0, '&q=java&category=libros')).flush(pageOf([product]));
      await harness.fixture.whenStable();

      button('Siguiente').click();
      await waitForUrl('/products?q=java&category=libros&page=2');
      expect(range()).toBe('13 a 24 de 30');
      http.expectOne(urlOf(1, '&q=java&category=libros')).flush(pageOf([product], 1));
    });

    it.each(['/products?category=libros', '/products?q=java'])(
      'clears the previous total while %s loads',
      async (url) => {
        await open('/products');
        http.expectOne(urlOf(0)).flush(pageOf([product]));
        await harness.fixture.whenStable();
        expect(range()).toBe('1 a 12 de 30');

        await open(url);
        expect(view().querySelector('mat-spinner')).not.toBeNull();
        expect(range()).toBe('');
        expect(button('Siguiente').getAttribute('aria-disabled')).toBe('true');

        http
          .expectOne((request) => request.urlWithParams.startsWith(urlOf(0)))
          .flush(pageOf([product], 0, 6));
        await harness.fixture.whenStable();
        expect(range()).toBe('1 a 6 de 6');
      },
    );

    it('cancels the pending request when the filter changes', async () => {
      await open('/products?q=java');
      const pending = http.expectOne(urlOf(0, '&q=java'));

      await open('/products?q=sql');

      expect(pending.cancelled).toBe(true);
      http.expectOne(urlOf(0, '&q=sql')).flush(pageOf([product]));
    });

    it('goes back to the previous search', async () => {
      TestBed.inject(Router).setUpLocationChangeListener();
      await open('/products?q=java');
      http.expectOne(urlOf(0, '&q=java')).flush(pageOf([product]));
      await open('/products?q=sql');
      http.expectOne(urlOf(0, '&q=sql')).flush(pageOf([product]));

      TestBed.inject(Location).back();
      await waitForUrl('/products?q=java');

      expect(searchBox().value).toBe('java');
      http.expectOne(urlOf(0, '&q=java')).flush(pageOf([product]));
    });

    it.each(['q=a&q=b', 'category=a&category=b', 'page=2&page=3', 'q=%20&category='])(
      'ignores %s in the URL',
      async (query) => {
        await open(`/products?${query}`);
        http.expectOne(urlOf(0)).flush(pageOf([product]));
      },
    );

    it('cuts a search longer than the API accepts', async () => {
      await open(`/products?q=${'a'.repeat(101)}`);
      http.expectOne(urlOf(0, `&q=${'a'.repeat(100)}`)).flush(pageOf([product]));
    });

    // page=3 checks that "no matches" wins over "nothing on this page" when there are no results at all.
    it.each(['q=zzz', 'category=unknown', 'q=zzz&category=libros&page=3'])(
      'offers to remove every filter when nothing matches %s',
      async (query) => {
        await open(`/products?${query}`);
        http
          .expectOne((request) => request.url === `${environment.apiUrl}/api/products`)
          .flush(pageOf([], 0, 0));
        await harness.fixture.whenStable();
        expect(view().textContent).toContain('No hay productos que coincidan con los filtros.');

        link('Quitar filtros').focus();
        link('Quitar filtros').click();
        await waitForUrl('/products');
        expect(document.activeElement).toBe(title());
        expect(searchBox().value).toBe('');
        expect(link('Todas').getAttribute('aria-current')).toBe('true');
        http.expectOne(urlOf(0)).flush(pageOf([product]));
      },
    );

    it('keeps the filters when going to the first page from one out of range', async () => {
      await open('/products?category=libros&page=9');
      http.expectOne(urlOf(8, '&category=libros')).flush(pageOf([], 8, 6));
      await harness.fixture.whenStable();

      expect(view().textContent).toContain('No hay productos en esta página.');
      const firstPage = link('Ir a la primera página');
      expect(firstPage.getAttribute('href')).toBe('/products?category=libros');

      firstPage.focus();
      firstPage.click();
      await waitForUrl('/products?category=libros');
      expect(document.activeElement).toBe(title());
      http.expectOne(urlOf(0, '&category=libros')).flush(pageOf([product], 0, 6));
    });

    it('leaves the focus alone when the link opens in another tab', async () => {
      await open('/products?q=zzz');
      http.expectOne(urlOf(0, '&q=zzz')).flush(pageOf([], 0, 0));
      await harness.fixture.whenStable();

      link('Quitar filtros').dispatchEvent(
        new MouseEvent('click', { ctrlKey: true, bubbles: true, cancelable: true }),
      );
      await open('/products?q=java');
      http.expectOne(urlOf(0, '&q=java')).flush(pageOf([product]));

      expect(document.activeElement).not.toBe(title());
    });

    it('shows the products even when the categories fail', async () => {
      await harness.navigateByUrl('/products');
      http.expectOne(`${environment.apiUrl}/api/categories`).error(new ProgressEvent('error'));
      http.expectOne(urlOf(0)).flush(pageOf([product]));
      await harness.fixture.whenStable();

      expect(view().textContent).toContain('No se pudieron cargar las categorías.');
      expect(view().textContent).toContain('Agenda semanal');
    });
  });

  it('shows the detail of a client error', async () => {
    await open('/products');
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
    await open('/products');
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
    await open('/products');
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
