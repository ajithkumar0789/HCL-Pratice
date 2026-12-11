import { Routes } from '@angular/router';
import { requireRole } from './auth/session';

const credentials = () => import('./auth/credentials-page').then(page => page.CredentialsPage);
const admin = requireRole('Admin');

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', loadComponent: credentials },
  { path: 'register', loadComponent: credentials, data: { registering: true } },
  {
    path: 'customer', canActivate: [requireRole('Customer')],
    loadComponent: () => import('./auth/portals').then(page => page.CustomerPortal),
  },
  {
    path: 'admin', canActivate: [admin], canActivateChild: [admin],
    loadComponent: () => import('./auth/portals').then(page => page.AdminPortal),
    children: [
      { path: '', redirectTo: 'inventory', pathMatch: 'full' },
      { path: 'inventory', loadComponent: () => import('./pages/inventory').then(page => page.InventoryPage) },
      { path: 'category', loadComponent: () => import('./pages/category/category').then(page => page.Category) },
      { path: 'product', loadComponent: () => import('./pages/product/product').then(page => page.Product) },
    ],
  },
  { path: 'category', redirectTo: 'admin/category' },
  { path: 'product', redirectTo: 'admin/product' },
  { path: '**', redirectTo: 'login' },
];
