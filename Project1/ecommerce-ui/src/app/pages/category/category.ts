import { Observable } from 'rxjs';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Category as CategoryService, CategoryData } from '../../services/category';
import { RowActions } from '../../shared/row-actions';
import { apiError } from '../../shared/api-error';

@Component({
  selector: 'app-category',
  imports: [ReactiveFormsModule, RowActions],
  templateUrl: './category.html',
})
export class Category implements OnInit {
  private readonly service = inject(CategoryService);
  readonly categories = signal<CategoryData[]>([]);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly loading = signal(true);
  readonly editingId = signal<number | null>(null);
  readonly deleting = signal<CategoryData | null>(null);
  readonly form = inject(FormBuilder).nonNullable.group({
    categoryName: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
  });

  ngOnInit() {
    this.refresh();
  }

  edit(row: CategoryData) {
    this.error.set('');
    this.editingId.set(row.categoryId);
    this.deleting.set(null);
    this.form.reset({ categoryName: row.categoryName });
  }

  cancelEdit() {
    this.editingId.set(null);
    this.form.reset();
  }

  save() {
    if (this.form.invalid || this.busy() || this.loading()) return;

    const request = this.form.getRawValue();
    request.categoryName = request.categoryName.trim();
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
        this.error.set(apiError(error, 'Could not save the category.'));
        this.busy.set(false);
      },
    });
  }

  confirmDelete(row: CategoryData) {
    this.busy.set(true);
    this.error.set('');
    this.service.delete(row.categoryId).subscribe({
      next: () => {
        if (this.editingId() === row.categoryId) this.cancelEdit();
        this.deleting.set(null);
        this.busy.set(false);
        this.refresh();
      },
      error: (error) => {
        this.error.set(apiError(error, 'Could not delete the category.'));
        this.busy.set(false);
      },
    });
  }

  refresh() {
    this.loading.set(true);
    this.error.set('');
    this.service.getCategories().subscribe({
      next: (rows) => {
        this.categories.set(rows);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(apiError(error, 'Could not load categories.'));
        this.loading.set(false);
      },
    });
  }
}
