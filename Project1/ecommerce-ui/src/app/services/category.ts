import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface CategoryData {
  categoryId: number;
  categoryName: string;
}

@Injectable({
  providedIn: 'root'
})
export class Category {
  private apiUrl = 'https://localhost:7012/api/Categories';

  constructor(private http: HttpClient) {}

  getCategories() {
    return this.http.get<CategoryData[]>(this.apiUrl);
  }
}