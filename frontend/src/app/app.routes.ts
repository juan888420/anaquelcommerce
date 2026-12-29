import { Routes } from '@angular/router';
import { ProductDetailPage } from './features/catalog/product-detail-page';
import { ProductListPage } from './features/catalog/product-list-page';
import { HealthPage } from './features/health/health-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'products' },
  { path: 'products', component: ProductListPage, title: 'Catálogo' },
  { path: 'products/:slug', component: ProductDetailPage, title: 'Producto' },
  { path: 'health', component: HealthPage, title: 'Estado del sistema' },
  { path: '**', redirectTo: 'products' },
];
