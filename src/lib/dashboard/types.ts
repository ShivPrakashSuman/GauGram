export interface DashboardProduct {
  _id: string;
  name: string;
  slug?: string;
  sku?: string;
  description?: string;
  category?: { _id: string; name?: string } | string;
  productType?: string;
  sellingPrice: number;
  mrp?: number;
  costPrice?: number;
  stockQty?: number;
  discountPercent?: number;
  gstPercent?: number;
  status?: string;
  isFeatured?: boolean;
  images?: Array<{ url: string; fileId?: string }>;
  unit?: string;
  hsnCode?: string;
  lowStockAlert?: number;
  barcode?: string;
  categoryName?: string;
}

export interface DashboardCategory {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  productType?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface DashboardOrder {
  _id: string;
  orderNumber: string;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string;
  total?: number;
  subtotal?: number;
  createdAt: string;
  customer?: { name?: string; phone?: string; email?: string };
  user?: { name?: string; email?: string };
  items?: Array<{
    name?: string;
    qty?: number;
    rate?: number;
    amount?: number;
    product?: { name?: string };
  }>;
  deliveryAddress?: {
    street?: string;
    city?: string;
    pincode?: string;
  };
  trackingHistory?: Array<{ status: string; note?: string; at: string }>;
  notes?: string;
  invoice?: string;
  /** 'online' | 'pos' | 'counter' — only online orders carry a delivery code. */
  channel?: string;
}
