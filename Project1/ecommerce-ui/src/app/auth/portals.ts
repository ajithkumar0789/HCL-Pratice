import { HttpClient } from '@angular/common/http';
import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { catchError, of } from 'rxjs';

@Component({
  imports: [RouterLink, RouterOutlet],
  template: `
    <h2>Admin portal</h2>
    <nav><a routerLink="category">Categories</a> | <a routerLink="product">Products</a></nav>
    <router-outlet />
  `,
})
export class AdminPortal {}

@Component({
  imports: [AsyncPipe],
  template: `
    <h2>Customer portal</h2>
    @if (profile | async; as customer) {
      <p>Signed in as {{ customer.email }}.</p>
    } @else {
      <p role="status">Loading your account…</p>
    }
    @if (failed) { <p role="alert">Unable to load your account. Sign in again to retry.</p> }
  `,
})
export class CustomerPortal {
  failed = false;
  readonly profile = inject(HttpClient).get<{ email: string }>('/api/auth/customer').pipe(
    catchError(() => {
      this.failed = true;
      return of(null);
    }),
  );
}
