import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Category } from './catalog.model';
import { ProductFilters } from './product-filters';

const categoriesUrl = `${environment.apiUrl}/api/categories`;

const categories: Category[] = [
  { id: 1, name: 'Libros', slug: 'libros' },
  { id: 3, name: 'Papelería', slug: 'papeleria' },
];

describe('ProductFilters', () => {
  let fixture: ComponentFixture<ProductFilters>;
  let http: HttpTestingController;
  let searches: string[];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  /** Renders the filters on the given URL, with the categories still loading. */
  async function render({ url = '/', text = '', category = '' } = {}): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    fixture = TestBed.createComponent(ProductFilters);
    fixture.componentRef.setInput('text', text);
    fixture.componentRef.setInput('category', category);
    searches = [];
    fixture.componentInstance.searchSubmit.subscribe((value) => searches.push(value));
    fixture.detectChanges();
  }

  async function flushCategories(): Promise<void> {
    http.expectOne(categoriesUrl).flush(categories);
    await fixture.whenStable();
  }

  function view(): HTMLElement {
    return fixture.nativeElement;
  }

  function searchBox(): HTMLInputElement {
    return view().querySelector('input')!;
  }

  function links(): HTMLAnchorElement[] {
    return Array.from(view().querySelectorAll('nav a'));
  }

  function currentLinks(): string[] {
    return links()
      .filter((link) => link.getAttribute('aria-current') === 'true')
      .map((link) => link.textContent);
  }

  function search(text: string): void {
    searchBox().value = text;
    view().querySelector<HTMLButtonElement>('button[type=submit]')!.click();
  }

  it('emits the trimmed text only when the form is submitted', async () => {
    await render();
    await flushCategories();

    searchBox().value = 'java';
    searchBox().dispatchEvent(new Event('input'));
    expect(searches).toEqual([]);

    search('  java  ');
    expect(searches).toEqual(['java']);
  });

  it('emits an empty text so the page can remove the search', async () => {
    await render({ text: 'java' });
    await flushCategories();

    search('   ');
    expect(searches).toEqual(['']);
  });

  it('prevents the browser from submitting the form and reloading the application', async () => {
    await render();
    await flushCategories();

    const event = new Event('submit', { cancelable: true });
    view().querySelector('form')!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('shows the current search and follows its changes, such as going back', async () => {
    await render({ text: 'java' });
    await flushCategories();
    expect(searchBox().value).toBe('java');
    expect(searchBox().maxLength).toBe(100);

    searchBox().value = 'sql';
    fixture.componentRef.setInput('text', '');
    fixture.detectChanges();
    expect(searchBox().value).toBe('');
  });

  it('links each category to its URL, keeping the search and dropping the page', async () => {
    await render({ url: '/?q=java&category=papeleria&page=2', category: 'papeleria' });
    await flushCategories();

    expect(links().map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Todas', '/?q=java'],
      ['Libros', '/?q=java&category=libros'],
      ['Papelería', '/?q=java&category=papeleria'],
    ]);
  });

  it.each([
    { category: '', current: ['Todas'] },
    { category: 'libros', current: ['Libros'] },
    { category: 'unknown', current: [] },
  ])(
    'marks $current as current when the category is "$category"',
    async ({ category, current }) => {
      await render({ category });
      await flushCategories();

      expect(currentLinks()).toEqual(current);
    },
  );

  it('allows searching while the categories load', async () => {
    await render();
    const pending = http.expectOne(categoriesUrl);

    expect(links().map((link) => link.textContent)).toEqual(['Todas']);
    search('java');
    expect(searches).toEqual(['java']);
    pending.flush(categories);
  });

  it('keeps the search available when the categories fail, and recovers on retry', async () => {
    await render();
    http.expectOne(categoriesUrl).error(new ProgressEvent('error'));
    await fixture.whenStable();

    expect(view().textContent).toContain('No se pudieron cargar las categorías.');
    search('java');
    expect(searches).toEqual(['java']);

    view().querySelector<HTMLButtonElement>('.categories-error button')!.click();
    fixture.detectChanges();
    await flushCategories();

    expect(view().textContent).not.toContain('No se pudieron cargar las categorías.');
    expect(links()).toHaveLength(3);
  });
});
