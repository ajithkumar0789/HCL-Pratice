import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { MedicineForm } from './medicine-form';
import { MedicineService } from '../../../../core/services/medicine.service';
import { Medicine } from '../../../../models/medicine.model';

describe('MedicineForm', () => {
  let component: MedicineForm;
  let fixture: ComponentFixture<MedicineForm>;
  let medicineService: {
    getMedicineById: ReturnType<typeof vi.fn>;
    addMedicine: ReturnType<typeof vi.fn>;
    updateMedicine: ReturnType<typeof vi.fn>;
  };
  let routeParams: Record<string, string>;
  beforeEach(async () => {
    routeParams = {};
    medicineService = {
      getMedicineById: vi.fn().mockReturnValue(of(medicine())),
      addMedicine: vi.fn().mockReturnValue(of(medicine())),
      updateMedicine: vi.fn().mockReturnValue(of(medicine()))
    };

    await TestBed.configureTestingModule({
      imports: [MedicineForm],
      providers: [
        provideRouter([]),
        { provide: MedicineService, useValue: medicineService },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => routeParams[key] ?? null
              }
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MedicineForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load medicine details in edit mode', () => {
    routeParams['id'] = '7';
    component.ngOnInit();

    expect(component.isEditMode()).toBe(true);
    expect(component.medicineId()).toBe(7);
    expect(medicineService.getMedicineById).toHaveBeenCalledWith(7);
  });

  it('should reject invalid form values', () => {
    component.onSubmit();

    expect(component.medicineForm.invalid).toBe(true);
    expect(medicineService.addMedicine).not.toHaveBeenCalled();
  });

  it('should add a valid medicine', () => {
    fillValidForm();

    component.onSubmit();

    expect(medicineService.addMedicine).toHaveBeenCalledWith({
      name: 'Test Medicine',
      category: 'Medicines',
      description: 'Test description',
      price: 12.5,
      stockQuantity: 20,
      imageUrl: null
    });
    expect(component.successMessage()).toBe('Medicine added successfully!');
  });

  it('should update a medicine in edit mode', () => {
    routeParams['id'] = '7';
    component.ngOnInit();
    fillValidForm();

    component.onSubmit();

    expect(medicineService.updateMedicine).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ name: 'Test Medicine' })
    );
    expect(component.successMessage()).toBe('Medicine updated successfully!');
  });

  it('should show a save error', () => {
    medicineService.addMedicine.mockReturnValue(
      throwError(() => ({ error: { message: 'Medicine already exists' } }))
    );
    fillValidForm();

    component.onSubmit();

    expect(component.isSaving()).toBe(false);
    expect(component.errorMessage()).toBe('Medicine already exists');
  });

  function fillValidForm(): void {
    component.medicineForm.setValue({
      name: 'Test Medicine',
      category: 'Medicines',
      description: 'Test description',
      price: 12.5,
      stockQuantity: 20,
      imageUrl: ''
    });
  }

  function medicine(overrides: Partial<Medicine> = {}): Medicine {
    return {
      medicineId: 7,
      name: 'Test Medicine',
      description: 'Test description',
      category: 'Medicines',
      price: 12.5,
      stockQuantity: 20,
      imageUrl: null,
      isActive: true,
      createdAt: '2026-01-01',
      ...overrides
    };
  }
});
