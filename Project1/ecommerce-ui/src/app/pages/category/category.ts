import { Component, OnInit, signal } from '@angular/core';
import { Category as CategoryService, CategoryData }
  from '../../services/category';

@Component({
  selector: 'app-category',
  imports: [],
  templateUrl: './category.html',
  styleUrl: './category.css'
})
export class Category implements OnInit {

  categories = signal<CategoryData[]>([]);

  constructor(private service: CategoryService) {}

  ngOnInit() {
    this.service.getCategories().subscribe(data => {
      this.categories.set(data);
    });
  }
}