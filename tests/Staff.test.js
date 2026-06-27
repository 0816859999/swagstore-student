const Staff = require('../models/Staff');
const Order = require('../models/Order');

describe('Staff permission and order creation', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const adminStaff = {
    id: 1,
    name: 'Admin User',
    role: 'admin',
    active: true,
  };

  const managerStaff = {
    id: 2,
    name: 'Manager User',
    role: 'manager',
    active: true,
  };

  const salesStaff = {
    id: 3,
    name: 'Sales User',
    role: 'sales',
    active: true,
  };

  const supportStaff = {
    id: 4,
    name: 'Support User',
    role: 'support',
    active: true,
  };

  const inactiveStaff = {
    id: 5,
    name: 'Inactive User',
    role: 'admin',
    active: false,
  };

  test('admin has staff management and order permissions', () => {
    expect(Staff.hasPermission(adminStaff, 'staff:manage')).toBe(true);
    expect(Staff.hasPermission(adminStaff, 'order:create')).toBe(true);
    expect(Staff.hasPermission(adminStaff, 'order:view')).toBe(true);
  });

  test('manager can create and update orders but cannot manage staff', () => {
    expect(Staff.hasPermission(managerStaff, 'order:create')).toBe(true);
    expect(Staff.hasPermission(managerStaff, 'order:update')).toBe(true);
    expect(Staff.hasPermission(managerStaff, 'staff:manage')).toBe(false);
  });

  test('sales can create orders but cannot update orders', () => {
    expect(Staff.hasPermission(salesStaff, 'order:create')).toBe(true);
    expect(Staff.hasPermission(salesStaff, 'order:view')).toBe(true);
    expect(Staff.hasPermission(salesStaff, 'order:update')).toBe(false);
  });

  test('support can only view orders', () => {
    expect(Staff.hasPermission(supportStaff, 'order:view')).toBe(true);
    expect(Staff.hasPermission(supportStaff, 'order:create')).toBe(false);
    expect(Staff.hasPermission(supportStaff, 'order:update')).toBe(false);
  });

  test('inactive staff has no permissions', () => {
    expect(Staff.hasPermission(inactiveStaff, 'order:create')).toBe(false);
    expect(Staff.hasPermission(inactiveStaff, 'staff:manage')).toBe(false);
  });

  test('unknown role has no permissions', () => {
    const unknownStaff = {
      id: 6,
      name: 'Unknown User',
      role: 'guest',
      active: true,
    };

    expect(Staff.hasPermission(unknownStaff, 'order:create')).toBe(false);
  });

  test('calculateOrderTotal calculates total from price and qty', () => {
    const total = Staff.calculateOrderTotal([
      { productId: 1, price: 100000, qty: 2 },
      { productId: 2, price: 50000, qty: 1 },
    ]);

    expect(total).toBe(250000);
  });

  test('calculateOrderTotal uses subtotal when provided', () => {
    const total = Staff.calculateOrderTotal([
      { productId: 1, price: 100000, qty: 2, subtotal: 180000 },
      { productId: 2, price: 50000, qty: 1 },
    ]);

    expect(total).toBe(230000);
  });

  test('calculateOrderTotal throws when items are empty', () => {
    expect(() => Staff.calculateOrderTotal([])).toThrow('Order items are required');
  });

  test('staff with order:create permission can create order', () => {
    const orderData = {
      id: 'ORD-STAFF-001',
      userId: 100,
      name: 'Test Customer',
      items: [
        { productId: 1, price: 100000, qty: 2 },
        { productId: 2, price: 50000, qty: 1 },
      ],
      placedAt: '2026-06-27T10:00:00.000Z',
    };

    jest.spyOn(Order, 'add').mockImplementation((order) => order);

    const order = Staff.createOrder(salesStaff, orderData);

    expect(Order.add).toHaveBeenCalledTimes(1);
    expect(order).toMatchObject({
      id: 'ORD-STAFF-001',
      userId: 100,
      name: 'Test Customer',
      total: 250000,
      createdByStaffId: 3,
      createdByStaffName: 'Sales User',
    });
  });

  test('staff without order:create permission cannot create order', () => {
    const orderData = {
      userId: 100,
      name: 'Test Customer',
      items: [
        { productId: 1, price: 100000, qty: 1 },
      ],
    };

    jest.spyOn(Order, 'add').mockImplementation((order) => order);

    expect(() => Staff.createOrder(supportStaff, orderData))
      .toThrow('Permission denied');

    expect(Order.add).not.toHaveBeenCalled();
  });

  test('inactive staff cannot create order', () => {
    const orderData = {
      userId: 100,
      name: 'Test Customer',
      items: [
        { productId: 1, price: 100000, qty: 1 },
      ],
    };

    expect(() => Staff.createOrder(inactiveStaff, orderData))
      .toThrow('Permission denied');
  });

  test('createOrder throws when customer is missing', () => {
    const orderData = {
      items: [
        { productId: 1, price: 100000, qty: 1 },
      ],
    };

    expect(() => Staff.createOrder(salesStaff, orderData))
      .toThrow('Customer is required');
  });
});