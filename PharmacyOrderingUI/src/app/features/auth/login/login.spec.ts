import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { LoginComponent } from './login';
import { AuthService } from '../../../core/services/auth';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authService: {
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let router: Router;
  let queryParams: Record<string, string>;

  beforeEach(async () => {
    queryParams = {};
    authService = {
      login: vi.fn(),
      logout: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: {
                get: (key: string) => queryParams[key] ?? null
              }
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should mark invalid fields as touched', () => {
    component.onSubmit();

    expect(component.loginForm.invalid).toBe(true);
    expect(component.loginForm.get('email')?.touched).toBe(true);
    expect(component.loginForm.get('password')?.touched).toBe(true);
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('should toggle password visibility', () => {
    expect(component.showPassword()).toBe(false);
    component.togglePassword();
    expect(component.showPassword()).toBe(true);
  });

  it('should show the registered-account information message', () => {
    queryParams['registered'] = 'true';

    component.ngOnInit();

    expect(component.infoMessage()).toBe(
      'Account created successfully! Please login to continue.'
    );
  });

  it('should show the session-expired information message', () => {
    queryParams['sessionExpired'] = 'true';

    component.ngOnInit();

    expect(component.infoMessage()).toBe(
      'Your session has expired. Please login again.'
    );
  });

  it('should login a customer and navigate to the customer dashboard', () => {
    authService.login.mockReturnValue(of({
      userId: '1',
      fullName: 'Test User',
      email: 'test@example.com',
      role: 'Customer',
      token: 'token',
      expiration: '2099-01-01'
    }));
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fillValidForm();

    component.onSubmit();

    expect(authService.login).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'Strong1!'
    });
    expect(navigate).toHaveBeenCalledWith(
      '/customer/dashboard',
      { replaceUrl: true }
    );
    expect(component.isLoading()).toBe(false);
  });

  it('should login an admin and navigate to the admin dashboard', () => {
    authService.login.mockReturnValue(of({
      userId: '1',
      fullName: 'Admin',
      email: 'admin@example.com',
      role: 'Admin',
      token: 'token',
      expiration: '2099-01-01'
    }));
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fillValidForm();

    component.onSubmit();

    expect(navigate).toHaveBeenCalledWith(
      '/admin/dashboard',
      { replaceUrl: true }
    );
  });

  it('should log out and report unsupported roles', () => {
    authService.login.mockReturnValue(of({
      userId: '1',
      fullName: 'Test',
      email: 'test@example.com',
      role: 'Manager',
      token: 'token',
      expiration: '2099-01-01'
    }));
    fillValidForm();

    component.onSubmit();

    expect(authService.logout).toHaveBeenCalled();
    expect(component.errorMessage()).toBe(
      'Your account has an unsupported role.'
    );
  });

  it('should show a connection error when the API is unavailable', () => {
    authService.login.mockReturnValue(throwError(() => ({ status: 0 })));
    fillValidForm();

    component.onSubmit();

    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toContain('Cannot connect to the API server');
  });

  it('should show the backend login error', () => {
    authService.login.mockReturnValue(throwError(() => ({
      status: 401,
      error: { message: 'Invalid credentials' }
    })));
    fillValidForm();

    component.onSubmit();

    expect(component.errorMessage()).toBe('Invalid credentials');
  });

  it('should clear stale errors before a valid login attempt', () => {
    authService.login.mockReturnValue(of({
      userId: '1',
      fullName: 'Test User',
      email: 'test@example.com',
      role: 'Customer',
      token: 'token',
      expiration: '2099-01-01'
    }));
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    component.errorMessage.set('Old error');
    fillValidForm();

    component.onSubmit();

    expect(component.errorMessage()).toBe('');
  });

  function fillValidForm(): void {
    component.loginForm.setValue({
      email: 'test@example.com',
      password: 'Strong1!'
    });
  }
});
