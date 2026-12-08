import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface ProductRequest {
  productName: string;
  price: number;
  stockQuantity: number;
  categoryId: number;
}

export interface ProductData extends ProductRequest {
  productId: number;
  categoryName: string;
}

@Injectable({ providedIn: 'root' })
export class Product {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/Products';

  getProducts() {
    return this.http.get<ProductData[]>(this.apiUrl);
  }

  get(id: number) {
    return this.http.get<ProductData>(`${this.apiUrl}/${id}`);
  }

  create(request: ProductRequest) {
    return this.http.post<ProductData>(this.apiUrl, request);
  }

  update(id: number, request: ProductRequest) {
    return this.http.put<void>(`${this.apiUrl}/${id}`, request);
  }

  delete(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
