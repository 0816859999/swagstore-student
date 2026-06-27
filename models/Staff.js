const Order = require('./Order');

const ROLE_PERMISSIONS = {
  admin: [
    'order:create',
    'order:view',
    'order:update',
    'order:cancel',
    'staff:manage',
  ],
  manager: [
    'order:create',
    'order:view',
    'order:update',
  ],
  sales: [
    'order:create',
    'order:view',
  ],
  support: [
    'order:view',
  ],
};

function normalizeRole(role) {
  if (!role || typeof role !== 'string') {
    return '';
  }

  return role.trim().toLowerCase();
}

function isActiveStaff(staff) {
  return Boolean(staff && staff.active === true);
}

function getPermissionsByRole(role) {
  const normalizedRole = normalizeRole(role);

  return ROLE_PERMISSIONS[normalizedRole] || [];
}

function hasPermission(staff, permission) {
  if (!isActiveStaff(staff)) {
    return false;
  }

  const permissions = getPermissionsByRole(staff.role);

  return permissions.includes(permission);
}

function requirePermission(staff, permission) {
  if (!hasPermission(staff, permission)) {
    throw new Error('Permission denied');
  }
}

function calculateOrderTotal(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Order items are required');
  }

  return items.reduce((total, item) => {
    const price = Number(item.price ?? item.product?.price ?? 0);
    const qty = Number(item.qty ?? 1);
    const subtotal = Number(item.subtotal ?? price * qty);

    return total + subtotal;
  }, 0);
}

function createOrder(staff, orderData) {
  requirePermission(staff, 'order:create');

  if (!orderData || !orderData.userId) {
    throw new Error('Customer is required');
  }

  const total = orderData.total ?? calculateOrderTotal(orderData.items);

  const order = {
    id: orderData.id || `ORD-${Date.now()}`,
    userId: orderData.userId,
    name: orderData.name || 'Walk-in Customer',
    items: orderData.items,
    total,
    placedAt: orderData.placedAt || new Date().toISOString(),
    createdByStaffId: staff.id,
    createdByStaffName: staff.name,
  };

  return Order.add(order);
}

module.exports = {
  ROLE_PERMISSIONS,
  getPermissionsByRole,
  hasPermission,
  requirePermission,
  calculateOrderTotal,
  createOrder,
};