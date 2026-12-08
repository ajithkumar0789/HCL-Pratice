import { Routes } from '@angular/router';
import { Category } from './pages/category/category';
import { Product } from './pages/product/product';

export const routes: Routes = [
  { path: '', redirectTo: 'category', pathMatch: 'full' },
  { path: 'category', component: Category },
  { path: 'product', component: Product }
];