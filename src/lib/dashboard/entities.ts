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
  /** Khata figures — attached by the list endpoint, not stored on the row. */
  outstanding?: number;
  currentDue?: number;
  previousDue?: number;
  entries?: number;
  lastEntryAt?: string | null;
}

/** One month of a customer's khata: goods taken against money received. */
export interface CustomerMonth {
  monthKey: string;
  label: string;
  billed: number;
  paid: number;
  outstanding: number;
  /** Same number as `outstanding`, under the name the payment dialog expects. */
  due: number;
  entries: number;
  status: "paid" | "partial" | "unpaid";
}

export interface CustomerDeliveryRow {
  _id: string;
  deliveryDate: string;
  items: { name: string; qty: number; unit?: string; rate: number; amount: number }[];
  totalAmount: number;
  monthKey: string;
  notes?: string;
}

export interface CustomerPaymentRow {
  _id: string;
  amount: number;
  paidAt: string;
  method?: string;
  status?: string;
  selfPaid?: boolean;
  reference?: string;
  notes?: string;
  monthKey?: string;
  allocations?: { monthKey: string; amount: number }[];
}

export interface CustomerLedger {
  customer: DashboardCustomer;
  months: CustomerMonth[];
  currentMonth: CustomerMonth;
  previousDue: number;
  summary: {
    totalBilled: number;
    totalPaid: number;
    outstanding: number;
    monthsTracked: number;
    currentMonthBilled: number;
    currentMonthPaid: number;
    currentMonthDue: number;
    previousDue: number;
  };
  deliveries: CustomerDeliveryRow[];
  payments: CustomerPaymentRow[];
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
  /** Dues split by month — attached by the list endpoint, not stored. */
  currentEarned?: number;
  currentQty?: number;
  currentPaid?: number;
  currentDue?: number;
  previousDue?: number;
  totalDue?: number;
}

/** What the payment dialog needs from a khata month, farmer or customer. */
export interface LedgerMonth {
  monthKey: string;
  label: string;
  due: number;
}

/** One month of a farmer's khata: milk earned against money handed over. */
export interface FarmerMonth {
  monthKey: string;
  label: string;
  quantity: number;
  earned: number;
  paid: number;
  due: number;
  entries: number;
  status: "paid" | "partial" | "unpaid";
}

export interface FarmerPaymentRow {
  _id: string;
  farmer?: DashboardFarmer | string;
  amount: number;
  paidAt: string;
  method?: string;
  reference?: string;
  notes?: string;
  allocations?: { monthKey: string; amount: number }[];
}

export interface FarmerLedger {
  farmer: DashboardFarmer;
  collections: MilkCollectionRow[];
  payments: FarmerPaymentRow[];
  months: FarmerMonth[];
  currentMonth: FarmerMonth;
  previousMonth: FarmerMonth;
  previousDue: number;
  summary: {
    totalQty: number;
    totalAmount: number;
    avgFat: number;
    paidAmount: number;
    pendingAmount: number;
    currentMonthEarned: number;
    currentMonthPaid: number;
    currentMonthDue: number;
    previousDue: number;
    monthsTracked: number;
  };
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
  appDownload?: {
    enabled?: boolean;
    badge?: string;
    title?: string;
    description?: string;
    playStoreUrl?: string;
    appStoreUrl?: string;
  };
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
