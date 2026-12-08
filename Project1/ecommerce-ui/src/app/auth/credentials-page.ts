import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { apiError } from '../shared/api-error';
import { Auth } from './session';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h2>{{ registering ? 'Create account' : 'Sign in' }}</h2>
    @if (error()) { <p role="alert">{{ error() }}</p> }
    <form [formGroup]="form" (ngSubmit)="submit()">
      <label>Email <input type="email" formControlName="email" autocomplete="username" /></label>
      <label>Password
        <input type="password" formControlName="password"
          [attr.autocomplete]="registering ? 'new-password' : 'current-password'" />
      </label>
      <button [disabled]="form.invalid || busy()">{{ registering ? 'Register' : 'Sign in' }}</button>
    </form>
    @if (registering) { <a routerLink="/login">Sign in</a> }
    @else { <a routerLink="/register">Create an account</a> }
  `,
})
export class CredentialsPage {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  readonly registering = inject(ActivatedRoute).snapshot.data['registering'] === true;
  readonly busy = signal(false);
  readonly error = signal('');
  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.maxLength(128), Validators.minLength(this.registering ? 12 : 1)]],
  });

  submit() {
    if (this.form.invalid || this.busy()) return;
    this.error.set('');
    this.busy.set(true);
    this.auth.submit(this.registering ? 'register' : 'login', this.form.getRawValue()).subscribe({
      next: (session) => {
        this.busy.set(false);
        void this.router.navigate([session.role === 'Admin' ? '/admin' : '/customer']);
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(error.status === 401 ? 'Invalid email or password.' :
          apiError(error, 'Unable to submit. Try again.'));
        this.busy.set(false);
      },
    });
  }
}
