import { apiError } from '../shared/api-error';
import { AsyncPipe, DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink, RouterOutlet } from '@angular/router';
import {
  BehaviorSubject,
  Observable,
  catchError,
  finalize,
  map,
  of,
  shareReplay,
  startWith,
  switchMap,
} from 'rxjs';
import { CartService } from '../services/cart';
import { Category } from '../services/category';
import { OrderService } from '../services/order';
import { Product } from '../services/product';
import { Auth } from './session';

type LoadState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string };

function load<T>(request: Observable<T>, message: string): Observable<LoadState<T>> {
  return request.pipe(
    map((data): LoadState<T> => ({ status: 'ready', data })),
    startWith({ status: 'loading' } as const),
    catchError(() => of({ status: 'error', message } as const)),
  );
}

@Component({
  imports: [RouterLink, RouterOutlet],
  template: `
    <h2>Admin portal</h2>
    <nav>
      <a routerLink="inventory">Inventory</a> | <a routerLink="category">Categories</a> |
      <a routerLink="product">Products</a>
    </nav>
    <router-outlet />
  `,
})
export class AdminPortal {}

@Component({
  imports: [AsyncPipe, DatePipe, DecimalPipe, ReactiveFormsModule],
  template: `
    <h2>Customer portal</h2>
    <p>Signed in as {{ auth.session()?.email }}.</p>

    <h3>Products</h3>

    <form (submit)="search($event, keyword.value, category.value, sort.value)">
      <label>
        Search products
        <input #keyword type="search" maxlength="150" />
      </label>

      <label>
        Category
        <select #category>
          <option value="">All categories</option>
          @if (categories$ | async; as state) {
            @if (state.status === 'ready') {
              @for (option of state.data; track option.categoryId) {
                <option [value]="option.categoryId">{{ option.categoryName }}</option>
              }
            }
          }
        </select>
      </label>

      <label>
        Sort
        <select #sort>
          <option value="name">Name</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </label>

      <button type="submit">Search</button>
    </form>

    @if (categories$ | async; as state) {
      @if (state.status === 'error') {
        <p role="alert">{{ state.message }}</p>
      }
    }

    @if (products$ | async; as state) {
      @switch (state.status) {
        @case ('loading') {
          <p role="status">Loading products…</p>
        }
        @case ('error') {
          <p role="alert">{{ state.message }}</p>
        }
        @case ('ready') {
          <ul>
            @for (product of state.data; track product.productId) {
              <li>
                <strong>{{ product.productName }}</strong>
                · {{ product.categoryName }}
                · {{ product.price | number: '1.2-2' }}
                · {{ product.stockQuantity }} in stock
                <button
                  type="button"
                  [disabled]="busy() || product.stockQuantity === 0"
                  (click)="add(product.productId)"
                >
                  Add to cart
                </button>
              </li>
            } @empty {
              <li>No products on this page.</li>
            }
          </ul>

          <button type="button" [disabled]="page() === 1" (click)="changePage(-1)">
            Previous
          </button>
          <span> Page {{ page() }} </span>
          <button
            type="button"
            [disabled]="state.data.length < pageSize || page() >= 100000"
            (click)="changePage(1)"
          >
            Next
          </button>
        }
      }
    }

    <h3>Cart</h3>

    @if (cartError()) {
      <p role="alert">{{ cartError() }}</p>
    }

    @if (cart$ | async; as state) {
      @switch (state.status) {
        @case ('loading') {
          <p role="status">Loading your cart…</p>
        }
        @case ('error') {
          <p role="alert">{{ state.message }}</p>
          <button type="button" (click)="reloadCart()">Retry</button>
        }
        @case ('ready') {
          @for (item of state.data.items; track item.productId) {
            <form (submit)="update($event, item.productId, quantity.valueAsNumber)">
              <strong>{{ item.productName }}</strong>

              <label>
                Quantity
                <input
                  #quantity
                  type="number"
                  min="1"
                  step="1"
                  required
                  [value]="item.quantity"
                />
              </label>

              <span>{{ item.lineTotal | number: '1.2-2' }}</span>
              <button type="submit" [disabled]="busy()">Update</button>
              <button type="button" [disabled]="busy()" (click)="remove(item.productId)">
                Remove
              </button>
            </form>
          } @empty {
            <p>Your cart is empty.</p>
          }

          <p><strong>Total:</strong> {{ state.data.total | number: '1.2-2' }}</p>
          @if (state.data.items.length) {
            <h4>Checkout</h4>
            <form [formGroup]="checkoutForm" (ngSubmit)="checkout()">
              <label>
                <span><input type="checkbox" formControlName="simulatePaymentFailure" /> Simulate payment failure</span>
              </label>
              <button type="submit" [disabled]="busy()">Place order</button>
            </form>
          }
        }
      }
    }

    @if (checkoutError()) {
      <p role="alert">{{ checkoutError() }}</p>
    }
    @if (placedOrderId(); as orderId) {
      <p role="status">Order #{{ orderId }} placed successfully.</p>
    }

    <h3>Order history</h3>
    @if (orders$ | async; as state) {
      @switch (state.status) {
        @case ('loading') {
          <p role="status">Loading your orders…</p>
        }
        @case ('error') {
          <p role="alert">{{ state.message }}</p>
          <button type="button" (click)="reloadOrders()">Retry order history</button>
        }
        @case ('ready') {
          @for (order of state.data; track order.orderId) {
            <details>
              <summary>
                Order #{{ order.orderId }} · {{ order.orderDateUtc | date: 'mediumDate' }}
                · {{ order.status }} · {{ order.totalAmount | number: '1.2-2' }}
              </summary>
              <ul>
                @for (item of order.items; track item.productId) {
                  <li>
                    Product #{{ item.productId }} · Quantity {{ item.quantity }}
                    · {{ item.lineTotal | number: '1.2-2' }}
                  </li>
                }
              </ul>
            </details>
          } @empty {
            <p>You haven’t placed any orders yet.</p>
          }
        }
      }
    }
  `,
})
export class CustomerPortal {
  readonly auth = inject(Auth);
  private readonly products = inject(Product);
  private readonly categories = inject(Category);
  private readonly cart = inject(CartService);
  private readonly orders = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pageSize = 10;
  readonly page = signal(1);
  readonly busy = signal(false);
  readonly cartError = signal('');

  readonly checkoutForm = inject(FormBuilder).nonNullable.group({
    simulatePaymentFailure: false,
  });
  readonly checkoutError = signal('');
  readonly placedOrderId = signal<number | null>(null);
  private readonly orderRefresh = new BehaviorSubject<void>(undefined);
  readonly orders$ = this.orderRefresh.pipe(
    switchMap(() => load(this.orders.getHistory(), 'Unable to load your orders.')),
  );

  private readonly query = new BehaviorSubject({
    search: '',
    categoryId: undefined as number | undefined,
    page: 1,
    sort: 'name',
  });

  private readonly cartRefresh = new BehaviorSubject<void>(undefined);

  readonly categories$ = load(this.categories.getCategories(), 'Unable to load categories.').pipe(shareReplay({ bufferSize: 1, refCount: true }));

  readonly products$ = this.query.pipe(
    switchMap(query =>
      load(
        this.products.searchProducts(query.search, query.page, query.categoryId, query.sort),
        'Unable to load products.',
      ),
    ),
  );

  readonly cart$ = this.cartRefresh.pipe(
    switchMap(() => load(this.cart.get(), 'Unable to load your cart.')),
  );

  search(event: Event, keyword: string, category: string, sort: string) {
    event.preventDefault();
    this.page.set(1);
    this.query.next({
      search: keyword,
      categoryId: category ? Number(category) : undefined,
      page: 1,
      sort,
    });
  }

  changePage(offset: number) {
    const page = this.page() + offset;
    if (page < 1 || page > 100000) return;

    this.page.set(page);
    this.query.next({ ...this.query.value, page });
  }

  reloadCart() {
    this.cartRefresh.next();
  }

  add(productId: number) {
    this.runCartAction(this.cart.add(productId));
  }

  update(event: Event, productId: number, quantity: number) {
    event.preventDefault();

    if (!Number.isInteger(quantity) || quantity < 1) {
      this.cartError.set('Enter a whole quantity greater than zero.');
      return;
    }

    this.runCartAction(this.cart.update(productId, quantity));
  }

  remove(productId: number) {
    this.runCartAction(this.cart.remove(productId));
  }

  reloadOrders() {
    this.orderRefresh.next();
  }

  checkout() {
    if (this.busy() || this.checkoutForm.invalid) return;

    this.busy.set(true);
    this.checkoutError.set('');
    this.placedOrderId.set(null);

    const { simulatePaymentFailure } = this.checkoutForm.getRawValue();
    this.orders.checkout(simulatePaymentFailure).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busy.set(false)),
    ).subscribe({
      next: order => {
        this.checkoutForm.reset();
        this.placedOrderId.set(order.orderId);
        this.reloadCart();
        this.reloadOrders();
      },
      error: (error: HttpErrorResponse) => {
        this.checkoutError.set(apiError(error, 'Unable to place your order.'));
      },
    });
  }


  private runCartAction(request: Observable<void>) {
    if (this.busy()) return;

    this.busy.set(true);
    this.cartError.set('');

    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busy.set(false)),
    ).subscribe({
      next: () => this.reloadCart(),
      error: (error: HttpErrorResponse) => {
        this.cartError.set(apiError(error, 'Unable to update your cart.'));
      },
    });
  }
}