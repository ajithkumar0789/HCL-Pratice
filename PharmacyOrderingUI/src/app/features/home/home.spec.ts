import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { HomeComponent } from './home';
import { AuthService } from '../../core/services/auth';
import { CartService } from '../../core/services/cart.service';
import { MedicineService } from '../../core/services/medicine.service';
import { Medicine } from '../../models/medicine.model';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let authService: {
    isCustomer: ReturnType<typeof vi.fn>;
    isLoggedIn: ReturnType<typeof vi.fn>;
    isAdmin: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let cartService: {
    loadCart: ReturnType<typeof vi.fn>;
    addToCart: ReturnType<typeof vi.fn>;
    resetLocalCart: ReturnType<typeof vi.fn>;
  };
  let medicineService: { getAllMedicines: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    authService = {
      isCustomer: vi.fn().mockReturnValue(false),
      isLoggedIn: vi.fn().mockReturnValue(false),
      isAdmin: vi.fn().mockReturnValue(false),
      logout: vi.fn()
    };
    cartService = {
      loadCart: vi.fn().mockReturnValue(of({})),
      addToCart: vi.fn().mockReturnValue(of({})),
      resetLocalCart: vi.fn()
    };
    medicineService = {
      getAllMedicines: vi.fn().mockReturnValue(of([
        medicine({ medicineId: 1, category: 'Pain Relief', name: 'Paracetamol' }),
        medicine({ medicineId: 2, category: 'Wellness', name: 'Vitamin C', isActive: false })
      ]))
    };

    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        { provide: CartService, useValue: cartService },
        { provide: MedicineService, useValue: medicineService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load only active medicines', () => {
    expect(component.medicines().map((item) => item.medicineId)).toEqual([1]);
  });

  it('should filter medicines by category and search term', () => {
    component.medicines.set([
      medicine({ medicineId: 1, name: 'Paracetamol', category: 'Pain Relief' }),
      medicine({ medicineId: 2, name: 'Vitamin C', category: 'Vitamins' })
    ]);
    component.selectCategory('Vitamins');
    component.searchTerm.set('c');

    expect(component.filteredMedicines().map((item) => item.medicineId)).toEqual([2]);
  });

  it('should show an error and stop loading when medicines fail', () => {
    medicineService.getAllMedicines.mockReturnValue(
      throwError(() => new Error('Request failed'))
    );

    component.loadMedicines();

    expect(component.errorMessage()).toBe(
      'Unable to load medicines. Please try again later.'
    );
    expect(component.isLoading()).toBe(false);
  });

  it('should add an in-stock medicine to the customer cart', () => {
    authService.isLoggedIn.mockReturnValue(true);
    const item = medicine({ medicineId: 1, name: 'Paracetamol', stockQuantity: 5 });

    component.addToCart(item);

    expect(cartService.addToCart).toHaveBeenCalledWith(1, 1);
  });

  function medicine(overrides: Partial<Medicine> = {}): Medicine {
    return {
      medicineId: 1,
      name: 'Test Medicine',
      description: 'Test description',
      category: 'General',
      price: 10,
      stockQuantity: 10,
      imageUrl: null,
      isActive: true,
      createdAt: '2026-01-01',
      ...overrides
    };
  }
});
