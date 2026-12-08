import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterStateSnapshot, provideRouter } from '@angular/router';
import { Auth, Session, bearerInterceptor, requireRole } from './session';
import { CredentialsPage } from './credentials-page';

describe('Portal authentication', () => {
  const credentials = { email: 'shopper@example.test', password: 'test password only' };
  const customer: Session = { email: credentials.email, token: 'test-token', role: 'Customer' };
  let http: HttpTestingController;
  let auth: Auth;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([bearerInterceptor])),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { data: { registering: true } } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
  });

  afterEach(() => http.verify());

  it('validates the registration form and submits credentials', () => {
    const page = TestBed.createComponent(CredentialsPage).componentInstance;
    page.form.setValue({ ...credentials, password: 'short' });
    expect(page.form.invalid).toBe(true);
    page.submit();
    http.expectNone('/api/auth/register');

    page.form.setValue(credentials);
    page.submit();
    const request = http.expectOne({ method: 'POST', url: '/api/auth/register' });
    expect(request.request.body).toEqual(credentials);
    request.flush({ title: 'This email is already registered.' }, { status: 409, statusText: 'Conflict' });
    expect(page.error()).toContain('already registered');
  });

  it('starts a session at login and clears it at sign-out', () => {
    auth.submit('login', credentials).subscribe();
    const request = http.expectOne({ method: 'POST', url: '/api/auth/login' });
    expect(request.request.body).toEqual(credentials);
    request.flush(customer);
    expect(auth.session()).toEqual(customer);

    auth.logout();
    expect(auth.session()).toBeNull();
  });

  it('guards each portal by role', () => {
    const route = TestBed.inject(ActivatedRoute).snapshot;
    const state = {} as RouterStateSnapshot;
    const check = (role: Session['role']) =>
      TestBed.runInInjectionContext(() => requireRole(role)(route, state));
    const router = TestBed.inject(Router);
    expect(check('Admin')).toEqual(router.parseUrl('/login'));
    auth.submit('login', credentials).subscribe();
    http.expectOne('/api/auth/login').flush(customer);
    expect(check('Customer')).toBe(true);
    expect(check('Admin')).toEqual(router.parseUrl('/customer'));
  });

  it('attaches a token only to app API requests', () => {
    auth.submit('login', credentials).subscribe();
    const login = http.expectOne('/api/auth/login');
    expect(login.request.headers.has('Authorization')).toBe(false);
    login.flush(customer);

    const client = TestBed.inject(HttpClient);
    client.get('/api/auth/customer').subscribe();
    const profile = http.expectOne('/api/auth/customer');
    expect(profile.request.headers.get('Authorization')).toBe('Bearer test-token');
    profile.flush({ email: customer.email });

    client.get('https://example.test/api').subscribe();
    const external = http.expectOne('https://example.test/api');
    expect(external.request.headers.has('Authorization')).toBe(false);
    external.flush({});
  });
});
