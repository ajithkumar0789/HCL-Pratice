import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { tap } from 'rxjs';

export interface Credentials {
  email: string;
  password: string;
}

export interface Session {
  token: string;
  email: string;
  role: 'Customer' | 'Admin';
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly current = signal<Session | null>(null);
  readonly session = this.current.asReadonly();

  submit(mode: 'register' | 'login', credentials: Credentials) {
    return this.http.post<Session>(`/api/auth/${mode}`, credentials).pipe(
      tap(session => this.current.set(session)),
    );
  }

  logout() {
    this.current.set(null);
  }
}

export function requireRole(role: Session['role']): CanActivateFn {
  return () => {
    const session = inject(Auth).session();
    const router = inject(Router);
    if (session?.role === role) return true;
    return router.createUrlTree([session?.role === 'Admin' ? '/admin' : session ? '/customer' : '/login']);
  };
}

export const bearerInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(Auth).session();
  if (!session || !request.url.startsWith('/api/') || request.url.startsWith('/api/auth/login') ||
      request.url.startsWith('/api/auth/register')) return next(request);

  return next(request.clone({ setHeaders: { Authorization: `Bearer ${session.token}` } }));
};
