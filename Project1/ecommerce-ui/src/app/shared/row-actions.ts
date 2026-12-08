import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-row-actions',
  template: `
    <button type="button" [disabled]="disabled()" (click)="edit.emit()">Edit</button>
    <button type="button" [disabled]="disabled()" (click)="remove.emit()">Delete</button>
  `,
})
export class RowActions {
  readonly disabled = input(false);
  readonly edit = output<void>();
  readonly remove = output<void>();
}
