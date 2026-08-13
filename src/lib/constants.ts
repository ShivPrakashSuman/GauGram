// All app-level constants (ported from backend/src/constants/index.js)

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  EMPLOYEE: 'employee',
  FARMER: 'farmer',
  CUSTOMER: 'customer',
  // The dashboard has a Franchises screen, so the role has to be a valid value
  // on the user schema or creating one fails validation.
  FRANCHISE: 'franchise',
  USER: 'user',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

/** Anyone who works behind the counter: POS, orders, the shop dashboard. */
export const ADMIN_ROLES: Role[] = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.EMPLOYEE];

/**
 * Owners and managers only.
 *
 * The dashboard already hides staff records, payroll, procurement and the books
 * from employees (see `EMPLOYEE_ALLOWED` in `dashboard/role-nav.ts`), but hiding
 * a page does not protect the endpoint behind it — an employee could read every
 * colleague's salary by calling the API directly. Sensitive routes guard on this
 * list instead.
 */
export const MANAGER_ROLES: Role[] = [ROLES.SUPER_ADMIN, ROLES.ADMIN];

export const ORDER_STATUS = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  PACKED: 'Packed',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
} as const;

export const PAYMENT_METHOD = {
  COD: 'COD',
  RAZORPAY: 'Razorpay',
  ONLINE: 'Online',
  CASH: 'Cash',
  UPI: 'UPI',
} as const;

export const ORDER_CHANNEL = {
  ONLINE: 'online',
  POS: 'pos',
  COUNTER: 'counter',
} as const;

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
} as const;

export const PRODUCT_TYPE = {
  DAIRY: 'dairy',
  BAKERY: 'bakery',
  BOTH: 'both',
} as const;

export const NOTIFICATION_TYPE = {
  LOW_STOCK: 'low_stock',
  NEW_ORDER: 'new_order',
  PAYMENT: 'payment',
  SYSTEM: 'system',
} as const;

export const CMS_SECTIONS = [
  'homepage_banners',
  'hero',
  'homepage',
  'testimonials',
  'footer',
  'seo',
  'social_links',
  // The FAQ and legal pages already read these sections and fall back to
  // hardcoded copy. Without them on the enum the section can never be saved, so
  // the fallback was the only thing those pages could ever show.
  'faq',
  'terms',
  'privacy_policy',
  'refund_policy',
  'returns',
  'cookies',
  'careers',
  'press',
] as const;

export const COLLECTIONS = {
  // Key/value app settings live in `settings`, not `appsettings` (which is empty).
  SETTINGS: 'settings',
  // Store rows live in `locations`; `storelocations` was never written to.
  LOCATIONS: 'locations',
  ORDER_ITEMS: 'orderitems',
} as const;
