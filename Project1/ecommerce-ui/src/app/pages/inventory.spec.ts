import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { InventoryPage } from './inventory';

describe('Inventory dashboard', () => {
  const data = {
    products: [{ productId: 1, productName: 'Laptop', categoryName: 'Electronics', stockQuantity: 5 }],
    categories: [{ categoryId: 1, categoryName: 'Electronics', productCount: 1, stockUnits: 5 }],
    paidOrders: 1,
    paidRevenue: 45000,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [InventoryPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('refreshes stock after an adjustment and recalculates the dashboard counts', () => {
    const fixture = TestBed.createComponent(InventoryPage);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/Inventory/dashboard').flush(data);
    fixture.detectChanges();
    expect(fixture.componentInstance.stockUnits()).toBe(5);
    expect(fixture.nativeElement.textContent).toContain('Laptop');

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = '2';
    fixture.nativeElement.querySelector('form')
      .dispatchEvent(new Event('submit', { cancelable: true }));
    const adjustment = http.expectOne({ method: 'POST', url: '/api/Inventory/1/adjustments' });
    expect(adjustment.request.body).toEqual({ quantityChange: 2 });
    adjustment.flush({ stockQuantity: 7 });
    http.expectOne('/api/Inventory/dashboard').flush({
      ...data, products: [{ ...data.products[0], stockQuantity: 7 }],
    });
    expect(fixture.componentInstance.stockUnits()).toBe(7);
    expect(fixture.componentInstance.lowStockCount()).toBe(0);
  });
});
