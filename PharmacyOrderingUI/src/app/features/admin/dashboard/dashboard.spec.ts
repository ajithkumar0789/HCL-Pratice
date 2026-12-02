import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { DashboardComponent } from './dashboard';
import { MedicineService } from '../../../core/services/medicine.service';
import { OrderService } from '../../../core/services/order.service';
import { Medicine } from '../../../models/medicine.model';
import { OrderResponse, OrderStatus } from '../../../models/order.model';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let medicineService: { getAllMedicines: ReturnType<typeof vi.fn> };
  let orderService: { getAllOrders: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    medicineService = { getAllMedicines: vi.fn().mockReturnValue(of([])) };
    orderService = { getAllOrders: vi.fn().mockReturnValue(of([])) };

    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        { provide: MedicineService, useValue: medicineService },
        { provide: OrderService, useValue: orderService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load medicine and order data on initialization', () => {
    expect(medicineService.getAllMedicines).toHaveBeenCalledOnce();
    expect(orderService.getAllOrders).toHaveBeenCalledOnce();
    expect(component.isLoading()).toBe(false);
  });

  it('should calculate inventory statistics from active medicines', () => {
    component.medicines.set([
      medicine({ medicineId: 1, stockQuantity: 5 }),
      medicine({ medicineId: 2, stockQuantity: 15 }),
      medicine({ medicineId: 3, stockQuantity: 0 }),
      medicine({ medicineId: 4, isActive: false, stockQuantity: 4 })
    ]);

    expect(component.totalMedicines()).toBe(4);
    expect(component.availableMedicines()).toBe(2);
    expect(component.lowStockMedicines()).toBe(1);
    expect(component.outOfStock()).toBe(1);
  });

  it('should calculate order totals and exclude cancelled revenue', () => {
    component.orders.set([
      order({ orderId: 1, totalAmount: 25, orderStatus: OrderStatus.Pending }),
      order({ orderId: 2, totalAmount: 40, orderStatus: OrderStatus.Confirmed }),
      order({ orderId: 3, totalAmount: 60, orderStatus: OrderStatus.Delivered }),
      order({ orderId: 4, totalAmount: 100, orderStatus: OrderStatus.Cancelled })
    ]);

    expect(component.totalOrders()).toBe(4);
    expect(component.pendingOrders()).toBe(2);
    expect(component.deliveredOrders()).toBe(1);
    expect(component.totalRevenue()).toBe(125);
  });

  it('should expose status labels and classes', () => {
    expect(component.statusLabel(OrderStatus.Delivered)).toBe('Delivered');
    expect(component.statusClass(OrderStatus.Cancelled)).toBe('status-cancelled');
  });

  it('should keep only the six most recent orders', () => {
    component.orders.set(Array.from({ length: 8 }, (_, index) =>
      order({ orderId: index + 1 })
    ));

    expect(component.recentOrders()).toHaveLength(6);
    expect(component.recentOrders()[0].orderId).toBe(1);
  });

  it('should show a medicine error and stop loading when medicine loading fails', () => {
    medicineService.getAllMedicines.mockReturnValue(
      throwError(() => new Error('Request failed'))
    );

    component.loadDashboardData();

    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toBe(
      'Unable to load medicine statistics.'
    );
  });

  it('should keep medicine statistics available when order loading fails', () => {
    orderService.getAllOrders.mockReturnValue(
      throwError(() => new Error('Request failed'))
    );

    component.loadDashboardData();

    expect(component.medicines()).toEqual([]);
    expect(component.orders()).toEqual([]);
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

  function order(overrides: Partial<OrderResponse> = {}): OrderResponse {
    return {
      orderId: 1,
      userId: 'user-1',
      orderDate: '2026-01-01',
      totalAmount: 10,
      orderStatus: OrderStatus.Pending,
      orderItems: [],
      ...overrides
    };
  }
});
