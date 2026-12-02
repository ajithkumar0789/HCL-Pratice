import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { RegisterComponent } from './register';
import { AuthService } from '../../../core/services/auth';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let authService: { register: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    authService = {
      register: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should mark every field as touched when submitted while invalid', () => {
    component.onSubmit();

    expect(component.registerForm.invalid).toBe(true);
    expect(component.registerForm.get('fullName')?.touched).toBe(true);
    expect(component.registerForm.get('confirmPassword')?.touched).toBe(true);
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('should reject mismatched passwords', () => {
    fillValidForm();
    component.registerForm.patchValue({ confirmPassword: 'Different1!' });
    component.registerForm.get('confirmPassword')?.markAsTouched();

    component.onSubmit();

    expect(component.passwordsDoNotMatch).toBe(true);
    expect(component.errorMessage()).toBe('Passwords do not match!');
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('should register a valid user and show the success response', () => {
    authService.register.mockReturnValue(of({ message: 'Account created' }));
    fillValidForm();

    component.onSubmit();

    expect(authService.register).toHaveBeenCalledWith({
      fullName: 'Test User',
      email: 'test@example.com',
      phoneNumber: '9876543210',
      password: 'Strong1!',
      confirmPassword: 'Strong1!'
    });
    expect(component.isLoading()).toBe(false);
    expect(component.successMessage()).toBe('Account created');
  });

  it('should show a connection error when the API is unavailable', () => {
    authService.register.mockReturnValue(throwError(() => ({ status: 0 })));
    fillValidForm();

    component.onSubmit();

    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toContain('Cannot connect to the API server');
  });

  it('should show backend validation errors', () => {
    authService.register.mockReturnValue(throwError(() => ({
      status: 400,
      error: { errors: ['Email already exists'] }
    })));
    fillValidForm();

    component.onSubmit();

    expect(component.errorMessage()).toBe('Email already exists');
  });

  it('should trim contact and name values before registration', () => {
    authService.register.mockReturnValue(of({ message: 'Account created' }));
    component.registerForm.setValue({
      fullName: '  Test User  ',
      email: 'test@example.com',
      phone: '9876543210',
      password: 'Strong1!',
      confirmPassword: 'Strong1!'
    });

    component.onSubmit();

    expect(authService.register).toHaveBeenCalledWith(
      expect.objectContaining({
        fullName: 'Test User',
        email: 'test@example.com',
        phoneNumber: '9876543210'
      })
    );
  });

  function fillValidForm(): void {
    component.registerForm.setValue({
      fullName: 'Test User',
      email: 'test@example.com',
      phone: '9876543210',
      password: 'Strong1!',
      confirmPassword: 'Strong1!'
    });
  }
});
