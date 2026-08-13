export interface AvatarField {
  url?: string;
  fileId?: string;
}

export interface DashboardCustomer {
  _id: string;
  name: string;
  email?: string;
  phone: string;
  address?: string;
  city?: string;
  gst?: string;
  lat?: number;
  lng?: number;
  status?: string;
  totalOrders?: number;
  totalSpent?: number;
  avatar?: AvatarField;
  createdAt?: string;
}

export interface DashboardFarmer {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  village?: string;
  bankAccount?: string;
  ifsc?: string;
  defaultFatRate?: number;
  totalMilkCollected?: number;
  totalPaid?: number;
  balance?: number;
  status?: string;
  avatar?: AvatarField;
  farmerCode?: string;
}

export interface DashboardEmployee {
  _id: string;
  user?: { _id: string; name?: string; email?: string; phone?: string; avatar?: string };
  employeeCode?: string;
  department?: string;
  designation?: string;
  salary?: number;
  joinDate?: string;
  status?: string;
  isTeamMember?: boolean;
  teamSortOrder?: number;
  avatar?: AvatarField;
}

export interface MilkCollectionRow {
  _id: string;
  collectionNumber?: string;
  farmer?: DashboardFarmer | string;
  pricingType?: "fat_snf" | "fixed";
  collectionDate?: string;
  session?: string;
  fatPercentage?: number;
  snf?: number;
  quantity?: number;
  ratePerLiter?: number;
  totalAmount?: number;
  isPaid?: boolean;
  notes?: string;
}

export interface DashboardExpense {
  _id: string;
  title: string;
  category: string;
  amount: number;
  expenseDate?: string;
  paymentMode?: string;
  reference?: string;
  notes?: string;
}

export interface DashboardNotification {
  data?: { replies?: { message: string; userName?: string; createdAt?: string }[] } & Record<string, unknown>;
  _id: string;
  type?: string;
  title: string;
  message?: string;
  isRead?: boolean;
  priority?: string;
  recipient?: { name?: string; email?: string };
  createdAt?: string;
}

export interface DashboardBlog {
  _id: string;
  title: string;
  slug?: string;
  excerpt?: string;
  content?: string;
  coverImage?: AvatarField;
  tags?: string[];
  isPublished?: boolean;
  publishedAt?: string;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string[];
  };
}

export interface TeamMemberPublic {
  _id: string;
  designation?: string;
  avatar?: AvatarField;
  user?: { name?: string; avatar?: string };
}

export interface HomepageSettings {
  showTestimonials?: boolean;
  showTeam?: boolean;
  showBlog?: boolean;
  showFarmerHighlights?: boolean;
}

export const EXPENSE_CATEGORIES = [
  { value: "salary", label: "Salary" },
  { value: "packaging", label: "Packaging" },
  { value: "delivery", label: "Delivery" },
  { value: "maintenance", label: "Maintenance" },
  { value: "utilities", label: "Utilities" },
  { value: "raw_material", label: "Raw Material" },
  { value: "transport", label: "Transport" },
  { value: "marketing", label: "Marketing" },
  { value: "other", label: "Other" },
] as const;
