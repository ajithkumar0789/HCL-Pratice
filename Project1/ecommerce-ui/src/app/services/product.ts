import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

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

  searchProducts(search = '', page = 1, categoryId?: number, sort = 'name') {
    const params: Record<string, string | number> = {
      search: search.trim(),
      page,
      pageSize: 10,
      sort,
    };

    if (categoryId !== undefined) {
      params['categoryId'] = categoryId;
    }

    return this.http.get<ProductData[]>(`${this.apiUrl}/search`, { params });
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