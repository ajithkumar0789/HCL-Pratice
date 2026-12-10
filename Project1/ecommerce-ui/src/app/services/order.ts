import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export interface OrderItem {
  productId: number;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  orderId: number;
  orderDateUtc: string;
  status: string;
  totalAmount: number;
  items: OrderItem[];
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/Orders';

  checkout(simulatePaymentFailure: boolean) {
    return this.http.post<Order>(`${this.url}/checkout`, { simulatePaymentFailure });
  }

  getHistory() {
    return this.http.get<Order[]>(this.url);
  }
}
