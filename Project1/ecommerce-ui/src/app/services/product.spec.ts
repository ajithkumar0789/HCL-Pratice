import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Product } from './product';

describe('Product API service', () => {
  let service: Product;
  let http: HttpTestingController;
  const url = '/api/Products';
  const row = { productId: 2, productName: 'Notebook', price: 4.5, stockQuantity: 10, categoryId: 1, categoryName: 'Office' };
  const request = { productName: 'Notebook', price: 4.5, stockQuantity: 10, categoryId: 1 };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(Product);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists records and reads one by ID', () => {
    service.getProducts().subscribe(rows => expect(rows).toEqual([row]));
    http.expectOne({ method: 'GET', url }).flush([row]);
    service.get(2).subscribe(result => expect(result).toEqual(row));
    http.expectOne({ method: 'GET', url: `${url}/2` }).flush(row);
  });

  it('posts the request and returns the created record', () => {
    service.create(request).subscribe(result => expect(result).toEqual(row));
    const post = http.expectOne({ method: 'POST', url });
    expect(post.request.body).toEqual(request);
    post.flush(row, { status: 201, statusText: 'Created' });
  });

  it('updates and deletes by ID', () => {
    service.update(2, request).subscribe();
    const put = http.expectOne({ method: 'PUT', url: `${url}/2` });
    expect(put.request.body).toEqual(request);
    put.flush(null, { status: 204, statusText: 'No Content' });

    service.delete(2).subscribe();
    http.expectOne({ method: 'DELETE', url: `${url}/2` }).flush(null, {
      status: 204,
      statusText: 'No Content',
    });
  });

  it('propagates request errors', () => {
    const onError = vi.fn();
    service.get(99).subscribe({ error: onError });
    http.expectOne({ method: 'GET', url: `${url}/99` }).flush(null, {
      status: 404,
      statusText: 'Not Found',
    });
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ status: 404 }));
  });
});
