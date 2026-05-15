export type AppRole =
  | "platform_admin"
  | "firm_admin"
  | "accountant"
  | "company_admin"
  | "uploader";

export type BusinessType =
  | "manufacturing"
  | "it_services"
  | "services"
  | "retail"
  | "trading"
  | "healthcare"
  | "other";

export type DocumentType =
  | "invoice_purchase"
  | "invoice_sales"
  | "payment_receipt"
  | "salary_register"
  | "bank_statement"
  | "ledger"
  | "other";

export type TxStatus =
  | "uploaded"
  | "ai_processed"
  | "under_review"
  | "accepted"
  | "rejected";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: AppRole;
  firm_id: string | null;
  company_id: string | null;
  created_at: string;
  last_seen_at: string | null;
}

export interface Firm {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  address: string | null;
  created_at: string;
  is_active: boolean;
}

export interface Company {
  id: string;
  firm_id: string;
  name: string;
  legal_name: string | null;
  gstin: string | null;
  pan: string | null;
  business_type: BusinessType;
  industry: string | null;
  address: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  logo_url: string | null;
  created_at: string;
  is_active: boolean;
}

export interface PaymentHead {
  id: string;
  company_id: string;
  name: string;
  code: string | null;
  description: string | null;
  is_income: boolean;
  sort_order: number;
}

export interface PaymentSubHead {
  id: string;
  head_id: string;
  name: string;
  description: string | null;
  sort_order: number;
}

export interface LineItem {
  description: string;
  qty?: number;
  unit_price?: number;
  amount?: number;
  tax?: number;
  hsn_sac?: string;
}

export interface Transaction {
  id: string;
  company_id: string;
  document_id: string | null;
  uploaded_by: string | null;
  reviewed_by: string | null;
  type: DocumentType;
  status: TxStatus;
  vendor_name: string | null;
  vendor_gstin: string | null;
  customer_name: string | null;
  invoice_number: string | null;
  invoice_date: string | null;
  due_date: string | null;
  subtotal: number | null;
  tax_amount: number | null;
  total_amount: number | null;
  currency: string | null;
  payment_head_id: string | null;
  payment_sub_head_id: string | null;
  category: string | null;
  ai_confidence: number | null;
  ai_raw: unknown | null;
  line_items: LineItem[] | null;
  review_notes: string | null;
  rejection_reason: string | null;
  is_duplicate: boolean;
  duplicate_of: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentRow {
  id: string;
  company_id: string;
  uploaded_by: string | null;
  type: DocumentType;
  storage_bucket: string;
  storage_path: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  preview_url: string | null;
  notes: string | null;
  created_at: string;
}

export interface Report {
  id: string;
  company_id: string;
  uploaded_by: string | null;
  title: string;
  description: string | null;
  period_start: string | null;
  period_end: string | null;
  storage_bucket: string;
  storage_path: string;
  file_name: string;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  company_id: string | null;
  firm_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  diff: unknown | null;
  message: string | null;
  ip_address: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  recipient_id: string;
  title: string;
  body: string | null;
  type: string;
  link: string | null;
  read: boolean;
  created_at: string;
}

export interface AIExtractionResult {
  vendor_name?: string;
  vendor_gstin?: string;
  customer_name?: string;
  invoice_number?: string;
  invoice_date?: string;
  due_date?: string;
  subtotal?: number;
  tax_amount?: number;
  total_amount?: number;
  currency?: string;
  category?:
    | "Travel"
    | "Utilities"
    | "Salaries"
    | "Office Expenses"
    | "Subscriptions"
    | "Raw Materials"
    | "Logistics"
    | "Other";
  payment_head_hint?: string;
  line_items?: LineItem[];
  confidence: number;
  notes?: string;
}
