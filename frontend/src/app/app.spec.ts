import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
      ],
    });
    fixture = TestBed.createComponent(App);
    router = TestBed.inject(Router);
  });

  it('shows a toolbar that links to the catalog', () => {
    fixture.detectChanges();

    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('mat-toolbar a');
    expect(link.textContent).toBe('AnaquelCommerce');
    expect(link.getAttribute('href')).toBe('/products');
  });

  it.each([
    { from: '/', to: '/products', page: 'app-product-list-page', title: 'Catálogo' },
    { from: '/unknown', to: '/products', page: 'app-product-list-page', title: 'Catálogo' },
    {
      from: '/products/agenda-semanal',
      to: '/products/agenda-semanal',
      page: 'app-product-detail-page',
      title: 'Producto',
    },
    { from: '/health', to: '/health', page: 'app-health-page', title: 'Estado del sistema' },
  ])('opens $page from $from', async ({ from, to, page, title }) => {
    await router.navigateByUrl(from);
    fixture.detectChanges();

    expect(router.url).toBe(to);
    expect(fixture.nativeElement.querySelector(page)).not.toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe(title);
  });
});
