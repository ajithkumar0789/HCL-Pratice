import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface CategoryRequest {
  categoryName: string;
}

export interface CategoryData extends CategoryRequest {
  categoryId: number;
}

@Injectable({ providedIn: 'root' })
export class Category {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/Categories';

  getCategories() {
    return this.http.get<CategoryData[]>(this.apiUrl);
  }

  get(id: number) {
    return this.http.get<CategoryData>(`${this.apiUrl}/${id}`);
  }

  create(request: CategoryRequest) {
    return this.http.post<CategoryData>(this.apiUrl, request);
  }

  update(id: number, request: CategoryRequest) {
    return this.http.put<void>(`${this.apiUrl}/${id}`, request);
  }

  delete(id: number) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
