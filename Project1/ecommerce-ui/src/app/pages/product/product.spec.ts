import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Product } from './product';

describe('Product management', () => {
  let fixture: ComponentFixture<Product>;
  let http: HttpTestingController;
  let screen: HTMLElement;
  const url = '/api/Products';
  const row = { productId: 2, productName: 'Notebook', price: 4.5, stockQuantity: 10, categoryId: 1, categoryName: 'Office' };
  const request = { productName: 'Notebook', price: 4.5, stockQuantity: 10, categoryId: 1 };

  function flushList(rows = [row]) {
    http.expectOne({ method: 'GET', url }).flush(rows);
    http.expectOne({ method: 'GET', url: '/api/Categories' }).flush([
      { categoryId: 1, categoryName: 'Office' },
    ]);
    fixture.detectChanges();
  }

  function click(label: string) {
    const button = Array.from(screen.querySelectorAll('button')).find(
      candidate => candidate.textContent?.trim() === label,
    );
    expect(button).toBeDefined();
    button!.click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Product],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Product);
    screen = fixture.nativeElement;
    fixture.detectChanges();
    flushList();
  });

  afterEach(() => http.verify());

  it('renders the list and creates a record through the form', () => {
    expect(screen.querySelector('tbody')?.textContent).toContain(row.productName);
    expect(screen.querySelector('tbody')?.textContent).toContain('4.50');
    expect(screen.querySelector('select')?.textContent).toContain('Office');
    expect(screen.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true);
    fixture.componentInstance.form.setValue(request);
    fixture.detectChanges();
    click('Add product');
    const post = http.expectOne({ method: 'POST', url });
    expect(post.request.body).toEqual(request);
    post.flush(row, { status: 201, statusText: 'Created' });
    flushList();
  });

  it('loads a selected record into the form and saves edits', () => {
    click('Edit');
    expect(fixture.componentInstance.form.getRawValue()).toEqual(request);
    fixture.componentInstance.form.patchValue({ productName: 'Updated' });
    click('Save product');
    const put = http.expectOne({ method: 'PUT', url: `${url}/${row.productId}` });
    expect(put.request.body).toEqual({ ...request, productName: 'Updated' });
    put.flush(null, { status: 204, statusText: 'No Content' });
    flushList([{ ...row, productName: 'Updated' }]);
    expect(screen.querySelector('tbody')?.textContent).toContain('Updated');
  });

  it('reports a delete failure and refreshes the list after retrying successfully', () => {
    const deleteUrl = `${url}/${row.productId}`;
    click('Delete');
    http.expectNone({ method: 'DELETE', url: deleteUrl });
    click('Confirm delete');
    http.expectOne({ method: 'DELETE', url: deleteUrl }).flush(
      { title: 'Delete failed' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect(screen.querySelector('[role="alert"]')?.textContent).toContain('Delete failed');
    click('Confirm delete');
    http.expectOne({ method: 'DELETE', url: deleteUrl }).flush(null, {
      status: 204,
      statusText: 'No Content',
    });
    flushList([]);
    expect(screen.textContent).toContain('No products yet');
  });
});
