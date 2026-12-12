import { apiError } from '../shared/api-error';
import { DecimalPipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

interface InventoryProduct {
  productId: number;
  productName: string;
  categoryName: string;
  stockQuantity: number;
}

interface InventoryDashboard {
  products: InventoryProduct[];
  categories: { categoryId: number; categoryName: string; productCount: number; stockUnits: number }[];
  paidOrders: number;
  paidRevenue: number;
}

@Component({
  imports: [DecimalPipe],
  template: `
    <h3>Inventory dashboard</h3>
    @if (error()) { <p role="alert">{{ error() }}</p> }
    @if (busy()) { <p role="status">Updating inventory…</p> }
    <button type="button" [disabled]="busy()" (click)="load()">Refresh</button>

    @if (dashboard(); as data) {
      <p>{{ data.paidOrders }} paid orders · Revenue {{ data.paidRevenue | number:'1.2-2' }}</p>
      <p>{{ stockUnits() }} units in stock · {{ lowStockCount() }} products at or below 5 units</p>

      <h4>Stock by category</h4>
      <ul>
        @for (category of data.categories; track category.categoryId) {
          <li>{{ category.categoryName }} · {{ category.productCount }} products · {{ category.stockUnits }} units</li>
        } @empty {
          <li>No categories yet.</li>
        }
      </ul>

      <h4>Adjust stock</h4>
      <p>Enter a positive number to add units or a negative number to remove them.</p>
      @for (product of data.products; track product.productId) {
        <form (submit)="adjust($event, product.productId, change)">
          <strong>{{ product.productName }}</strong>
          <span>{{ product.categoryName }} · {{ product.stockQuantity }} in stock</span>
          <label>
            Stock change for {{ product.productName }}
            <input #change type="number" step="1" required />
          </label>
          <button type="submit" [disabled]="busy()">Apply adjustment</button>
        </form>
      } @empty {
        <p>No products yet.</p>
      }
    }
  `,
})
export class InventoryPage {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  readonly dashboard = signal<InventoryDashboard | null>(null);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly stockUnits = computed(() =>
    this.dashboard()?.products.reduce((total, product) => total + product.stockQuantity, 0) ?? 0,
  );
  readonly lowStockCount = computed(() =>
    this.dashboard()?.products.filter(product => product.stockQuantity <= 5).length ?? 0,
  );

  constructor() {
    this.load();
  }

  load() {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.dashboardRequest().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busy.set(false)),
    ).subscribe({
      next: data => this.dashboard.set(data),
      error: () => this.error.set('Unable to load the inventory dashboard.'),
    });
  }

  adjust(event: Event, productId: number, input: HTMLInputElement) {
    event.preventDefault();
    if (this.busy()) return;

    const quantityChange = input.valueAsNumber;
    if (!Number.isInteger(quantityChange) || quantityChange === 0 ||
        quantityChange < -2147483648 || quantityChange > 2147483647) {
      this.error.set('Enter a nonzero whole number within the allowed range.');
      return;
    }

    this.busy.set(true);
    this.error.set('');
    this.http.post(`/api/Inventory/${productId}/adjustments`, { quantityChange }).pipe(
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => {
        input.value = '';
        this.busy.set(false);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.busy.set(false);
        this.error.set(apiError(error, 'Unable to adjust stock.'));
      },
    });
  }

  private dashboardRequest() {
    return this.http.get<InventoryDashboard>('/api/Inventory/dashboard');
  }
}
