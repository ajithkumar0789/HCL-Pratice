import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CustomerPortal } from './portals';

describe('Customer catalog and cart', () => {
  let fixture: ComponentFixture<CustomerPortal>;
  let http: HttpTestingController;
  const laptop = {
    productId: 1, productName: 'Laptop', stockQuantity: 10,
    price: 45000, categoryId: 1, categoryName: 'Electronics',
  };

  function products() {
    return http.expectOne(request => request.url === '/api/Products/search');
  }

  function cart(quantity = 0) {
    const total = laptop.price * quantity;
    http.expectOne({ method: 'GET', url: '/api/Cart' }).flush({
      total,
      items: quantity ? [{
        productId: laptop.productId, productName: laptop.productName, quantity, lineTotal: total,
      }] : [],
    });
    fixture.detectChanges();
  }

  function click(text: string) {
    const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
    const button = Array.from(buttons).find(candidate => candidate.textContent?.trim() === text);
    expect(button).toBeDefined();
    button!.click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CustomerPortal],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CustomerPortal);
    fixture.detectChanges();

    http.expectOne('/api/Categories').flush([{ categoryId: 1, categoryName: 'Electronics' }]);
    products().flush([laptop]);
    http.expectOne({ method: 'GET', url: '/api/Orders' }).flush([]);
    cart();
  });

  afterEach(() => http.verify());

  it('sends filters, sort order and page to the search API', () => {
    fixture.componentInstance.search(new Event('submit'), 'Laptop', '1', 'price-desc');
    const first = products();
    expect(first.request.params.get('search')).toBe('Laptop');
    expect(first.request.params.get('categoryId')).toBe('1');
    expect(first.request.params.get('sort')).toBe('price-desc');
    expect(first.request.params.get('page')).toBe('1');
    first.flush(Array.from({ length: 10 }, (_, index) => ({ ...laptop, productId: index + 1 })));
    fixture.detectChanges();

    click('Next');
    const second = products();
    expect(second.request.params.get('page')).toBe('2');
    second.flush([]);
  });

  it('refreshes the cart after adding, updating and removing a product', () => {
    click('Add to cart');
    const add = http.expectOne({ method: 'POST', url: '/api/Cart/items' });
    expect(add.request.body).toEqual({ productId: 1, quantity: 1 });
    add.flush(null, { status: 204, statusText: 'No Content' });
    cart(1);

    fixture.componentInstance.update(new Event('submit'), 1, 4);
    const update = http.expectOne({ method: 'PUT', url: '/api/Cart/items/1' });
    expect(update.request.body).toEqual({ quantity: 4 });
    update.flush(null, { status: 204, statusText: 'No Content' });
    cart(4);
    expect(fixture.nativeElement.textContent).toContain('180,000.00');

    click('Remove');
    http.expectOne({ method: 'DELETE', url: '/api/Cart/items/1' })
      .flush(null, { status: 204, statusText: 'No Content' });
    cart();
    expect(fixture.nativeElement.textContent).toContain('Your cart is empty.');
  });

  it('places an order and refreshes the cart and order history', () => {
    click('Add to cart');
    http.expectOne({ method: 'POST', url: '/api/Cart/items' })
      .flush(null, { status: 204, statusText: 'No Content' });
    cart(1);

    click('Place order');
    const checkout = http.expectOne({ method: 'POST', url: '/api/Orders/checkout' });
    expect(checkout.request.body).toEqual({ simulatePaymentFailure: false });
    const paidOrder = {
      orderId: 12,
      orderDateUtc: '2026-12-10T10:00:00Z',
      status: 'Paid',
      totalAmount: 45000,
      items: [{ productId: 1, quantity: 1, unitPrice: 45000, lineTotal: 45000 }],
    };
    checkout.flush(paidOrder, { status: 201, statusText: 'Created' });
    http.expectOne({ method: 'GET', url: '/api/Orders' }).flush([paidOrder]);
    cart();
    expect(fixture.nativeElement.textContent).toContain('Order #12 placed successfully.');
    expect(fixture.nativeElement.querySelector('summary')?.textContent).toContain('Paid');
    expect(fixture.nativeElement.textContent).toContain('Your cart is empty.');
  });

  it('keeps the cart available when simulated payment fails', () => {
    click('Add to cart');
    http.expectOne({ method: 'POST', url: '/api/Cart/items' })
      .flush(null, { status: 204, statusText: 'No Content' });
    cart(1);

    fixture.componentInstance.checkoutForm.setValue({ simulatePaymentFailure: true });
    click('Place order');
    const checkout = http.expectOne({ method: 'POST', url: '/api/Orders/checkout' });
    expect(checkout.request.body).toEqual({ simulatePaymentFailure: true });
    checkout.flush(
      { message: 'The simulated payment failed. Your cart is still available.' },
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('The simulated payment failed.');
    expect(fixture.nativeElement.textContent).toContain('45,000.00');
    http.expectNone('/api/Cart');
    http.expectNone('/api/Orders');
  });


  it('shows the stock error without refreshing the cart', () => {
    click('Add to cart');
    http.expectOne({ method: 'POST', url: '/api/Cart/items' }).flush(
      { message: 'Not enough stock for this quantity.' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('Not enough stock');
    http.expectNone('/api/Cart');
  });
});
