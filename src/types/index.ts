export type UserRole =
  | "super_admin"
  | "admin"
  | "employee"
  | "farmer"
  | "customer"
  | "user";

export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  address?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ApiResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

export interface Product {
  _id: string;
  name: string;
  slug?: string;
  description?: string;
  price: number;
  salePrice?: number;
  images?: string[];
  category?: string | Category;
  stock?: number;
  isFeatured?: boolean;
  productType?: string;
  rating?: number;
  sku?: string;
  /** Per-product GST rate; the cart totals depend on it. */
  gstPercent?: number;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  productType?: string;
  productCount?: number;
  sortOrder?: number;
}

export interface BlogPost {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  featuredImage?: string;
  author?: string;
  tags?: string[];
  commentsCount?: number;
  publishedAt?: string;
  createdAt?: string;
  isPublished?: boolean;
}

export interface Testimonial {
  _id: string;
  name: string;
  role?: string;
  content: string;
  rating?: number;
  image?: string;
}

export interface Order {
  _id: string;
  orderNumber?: string;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string;
  totalAmount?: number;
  total?: number;
  subtotal?: number;
  items?: OrderItem[];
  createdAt: string;
  deliveryAddress?: string;
}

export interface OrderItem {
  product: string | Product;
  name: string;
  quantity: number;
  price: number;
}

export interface CmsSection {
  section: string;
  data: Record<string, unknown>;
}

export interface BannerSlide {
  subTitle?: string;
  title?: string;
  highlight?: string;
  description?: string;
  ctaText?: string;
  ctaLink?: string;
  image?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  /** Copied from the product so the cart taxes each line at its own rate. */
  gstPercent?: number;
}

export interface AnalyticsOverview {
  totalRevenue?: number;
  totalOrders?: number;
  totalCustomers?: number;
  totalProducts?: number;
  pendingOrders?: number;
  lowStockProducts?: number;
}
