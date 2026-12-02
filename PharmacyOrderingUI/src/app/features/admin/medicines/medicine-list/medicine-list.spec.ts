import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { MedicineList } from './medicine-list';
import { MedicineService } from '../../../../core/services/medicine.service';
import { Medicine } from '../../../../models/medicine.model';

describe('MedicineList', () => {
  let component: MedicineList;
  let fixture: ComponentFixture<MedicineList>;
  let medicineService: {
    getAllMedicines: ReturnType<typeof vi.fn>;
    deleteMedicine: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    medicineService = {
      getAllMedicines: vi.fn().mockReturnValue(of([])),
      deleteMedicine: vi.fn().mockReturnValue(of('ok'))
    };

    await TestBed.configureTestingModule({
      imports: [MedicineList],
      providers: [
        provideRouter([]),
        { provide: MedicineService, useValue: medicineService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MedicineList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load medicines and stop loading', () => {
    component.loadMedicines();

    expect(medicineService.getAllMedicines).toHaveBeenCalled();
    expect(component.isLoading()).toBe(false);
  });

  it('should show an error when loading fails', () => {
    medicineService.getAllMedicines.mockReturnValue(
      throwError(() => new Error('Request failed'))
    );

    component.loadMedicines();

    expect(component.errorMessage()).toBe('Unable to load medicines.');
    expect(component.isLoading()).toBe(false);
  });

  it('should filter by category, search text, and stock state', () => {
    component.medicines.set([
      medicine({ medicineId: 1, name: 'Paracetamol', category: 'Pain Relief', stockQuantity: 20 }),
      medicine({ medicineId: 2, name: 'Bandage', category: 'First Aid', stockQuantity: 5 }),
      medicine({ medicineId: 3, name: 'Empty Pack', category: 'First Aid', stockQuantity: 0 })
    ]);
    component.selectedCategory.set('First Aid');
    component.searchTerm.set('band');
    component.stockFilter.set('LowStock');

    expect(component.filteredMedicines().map((item) => item.medicineId)).toEqual([2]);
  });

  it('should deactivate a medicine after confirmation', () => {
    const item = medicine({ medicineId: 7, name: 'Paracetamol' });
    component.medicines.set([item]);

    component.confirmDeactivate(item);

    expect(medicineService.deleteMedicine).toHaveBeenCalledWith(7);
    expect(component.medicines()).toEqual([]);
    expect(component.successMessage()).toBe('Paracetamol has been deactivated.');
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
