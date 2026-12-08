import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { forkJoin, Observable } from 'rxjs';
import { Category as CategoryService, CategoryData } from '../../services/category';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Product as ProductService, ProductData } from '../../services/product';
import { RowActions } from '../../shared/row-actions';
import { apiError } from '../../shared/api-error';

@Component({
  selector: 'app-product',
  imports: [ReactiveFormsModule, RowActions, DecimalPipe],
  templateUrl: './product.html',
})
export class Product implements OnInit {
  private readonly service = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  readonly products = signal<ProductData[]>([]);
  readonly categories = signal<CategoryData[]>([]);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly loading = signal(true);
  readonly editingId = signal<number | null>(null);
  readonly deleting = signal<ProductData | null>(null);
  readonly form = inject(FormBuilder).nonNullable.group({
    productName: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
    price: [0, [Validators.required, Validators.min(0), Validators.max(99999999.99), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
    stockQuantity: [0, [Validators.required, Validators.min(0), Validators.max(2147483647), Validators.pattern(/^\d+$/)]],
    categoryId: [0, [Validators.required, Validators.min(1)]],
  });

  ngOnInit() {
    this.refresh();
  }

  edit(row: ProductData) {
    this.error.set('');
    this.editingId.set(row.productId);
    this.deleting.set(null);
    this.form.reset(row);
  }

  cancelEdit() {
    this.editingId.set(null);
    this.form.reset();
  }

  save() {
    if (this.form.invalid || this.busy() || this.loading()) return;

    const request = this.form.getRawValue();
    request.productName = request.productName.trim();
    const id = this.editingId();
    const operation: Observable<unknown> = id === null ? this.service.create(request) : this.service.update(id, request);
    this.busy.set(true);
    this.error.set('');
    operation.subscribe({
      next: () => {
        this.cancelEdit();
        this.busy.set(false);
        this.refresh();
      },
      error: (error) => {
        this.error.set(apiError(error, 'Could not save the product.'));
        this.busy.set(false);
      },
    });
  }

  confirmDelete(row: ProductData) {
    this.busy.set(true);
    this.error.set('');
    this.service.delete(row.productId).subscribe({
      next: () => {
        if (this.editingId() === row.productId) this.cancelEdit();
        this.deleting.set(null);
        this.busy.set(false);
        this.refresh();
      },
      error: (error) => {
        this.error.set(apiError(error, 'Could not delete the product.'));
        this.busy.set(false);
      },
    });
  }

  refresh() {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      products: this.service.getProducts(),
      categories: this.categoryService.getCategories(),
    }).subscribe({
      next: ({ products, categories }) => {
        this.products.set(products);
        this.categories.set(categories);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(apiError(error, 'Could not load products.'));
        this.loading.set(false);
      },
    });
  }
}
