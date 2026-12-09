import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

export interface CartItem {
  productId: number;
  productName: string;
  quantity: number;
  lineTotal: number;
}

export interface CartData {
  items: CartItem[];
  total: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/Cart';

  get() {
    return this.http.get<CartData>(this.url);
  }

  add(productId: number) {
    return this.http.post<void>(`${this.url}/items`, {
      productId,
      quantity: 1,
    });
  }

  update(productId: number, quantity: number) {
    return this.http.put<void>(`${this.url}/items/${productId}`, { quantity });
  }

  remove(productId: number) {
    return this.http.delete<void>(`${this.url}/items/${productId}`);
  }
}