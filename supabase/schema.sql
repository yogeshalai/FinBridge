-- ============================================================
-- FinBridge — Multi-tenant Financial Data Exchange Platform
-- Complete PostgreSQL schema for Supabase
-- ============================================================
-- Tenancy levels:
--   platform_admin   -> manages firms
--   firm_admin       -> manages accountants + companies
--   accountant       -> reviews uploaded transactions
--   company_admin    -> manages company users, uploads
--   uploader         -> uploads only
-- ============================================================

create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

-- ---------- ENUMS ----------
do $$ begin
  create type app_role as enum (
    'platform_admin','firm_admin','accountant','company_admin','uploader'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type business_type as enum (
    'manufacturing','it_services','services','retail','trading','healthcare','other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type document_type as enum (
    'invoice_purchase','invoice_sales','payment_receipt',
    'salary_register','bank_statement','ledger','other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type tx_status as enum (
    'uploaded','ai_processed','under_review','accepted','rejected'
  );
exception when duplicate_object then null; end $$;

-- ---------- CORE TABLES ----------

-- An accounting firm
create table if not exists firms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  logo_url text,
  contact_email text,
  contact_phone text,
  address text,
  created_at timestamptz not null default now(),
  is_active boolean not null default true
);

-- Companies onboarded by a firm
create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references firms(id) on delete cascade,
  name text not null,
  legal_name text,
  gstin text,
  pan text,
  business_type business_type not null default 'services',
  industry text,
  address text,
  contact_email text,
  contact_phone text,
  logo_url text,
  created_at timestamptz not null default now(),
  is_active boolean not null default true
);
create index if not exists companies_firm_idx on companies(firm_id);

-- Profiles for every authenticated user; mirrors auth.users.id
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  role app_role not null default 'uploader',
  firm_id uuid references firms(id) on delete set null,
  company_id uuid references companies(id) on delete set null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);
create index if not exists profiles_firm_idx on profiles(firm_id);
create index if not exists profiles_company_idx on profiles(company_id);

-- Payment heads (top level categorization) — configured per company
create table if not exists payment_heads (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  name text not null,
  code text,
  description text,
  is_income boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (company_id, name)
);
create index if not exists payment_heads_company_idx on payment_heads(company_id);

create table if not exists payment_sub_heads (
  id uuid primary key default gen_random_uuid(),
  head_id uuid not null references payment_heads(id) on delete cascade,
  name text not null,
  description text,
  sort_order int not null default 0,
  unique (head_id, name)
);
create index if not exists payment_sub_heads_head_idx on payment_sub_heads(head_id);

-- Uploaded documents (raw files)
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  uploaded_by uuid references profiles(id) on delete set null,
  type document_type not null,
  storage_bucket text not null,
  storage_path text not null,
  file_name text not null,
  file_size bigint,
  mime_type text,
  preview_url text,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists documents_company_idx on documents(company_id);
create index if not exists documents_type_idx on documents(type);

-- Transactions extracted/derived from documents
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  document_id uuid references documents(id) on delete cascade,
  uploaded_by uuid references profiles(id) on delete set null,
  reviewed_by uuid references profiles(id) on delete set null,
  type document_type not null,
  status tx_status not null default 'uploaded',
  -- core financial fields
  vendor_name text,
  vendor_gstin text,
  customer_name text,
  invoice_number text,
  invoice_date date,
  due_date date,
  subtotal numeric(14,2),
  tax_amount numeric(14,2),
  total_amount numeric(14,2),
  currency text default 'INR',
  -- categorization
  payment_head_id uuid references payment_heads(id) on delete set null,
  payment_sub_head_id uuid references payment_sub_heads(id) on delete set null,
  category text, -- AI categorization label (travel/utilities/salary/...)
  -- AI metadata
  ai_confidence numeric(4,3),
  ai_raw jsonb,
  line_items jsonb, -- [{description, qty, unit_price, amount, tax}]
  -- workflow
  review_notes text,
  rejection_reason text,
  is_duplicate boolean not null default false,
  duplicate_of uuid references transactions(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tx_company_idx on transactions(company_id);
create index if not exists tx_status_idx on transactions(status);
create index if not exists tx_invoice_idx on transactions(invoice_number);
create index if not exists tx_date_idx on transactions(invoice_date);
create index if not exists tx_vendor_idx on transactions(vendor_name);

-- MIS / generic reports uploaded by accountants
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  uploaded_by uuid references profiles(id) on delete set null,
  title text not null,
  description text,
  period_start date,
  period_end date,
  storage_bucket text not null default 'reports',
  storage_path text not null,
  file_name text not null,
  file_size bigint,
  mime_type text,
  created_at timestamptz not null default now()
);
create index if not exists reports_company_idx on reports(company_id);

-- Audit trail
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id) on delete set null,
  company_id uuid references companies(id) on delete set null,
  firm_id uuid references firms(id) on delete set null,
  action text not null, -- 'upload','edit','approve','reject','report_upload','login'
  entity_type text,     -- 'document','transaction','report','user'
  entity_id uuid,
  diff jsonb,
  message text,
  ip_address text,
  created_at timestamptz not null default now()
);
create index if not exists audit_company_idx on audit_logs(company_id);
create index if not exists audit_created_idx on audit_logs(created_at desc);

-- Notifications (realtime via Supabase)
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  body text,
  type text not null default 'info', -- info|success|warning|error
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_recipient_idx on notifications(recipient_id, read);

-- Smart category catalog (shared across firm)
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid references firms(id) on delete cascade,
  name text not null,
  description text,
  color text,
  icon text,
  unique (firm_id, name)
);

-- ---------- TRIGGERS ----------

create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists tx_set_updated_at on transactions;
create trigger tx_set_updated_at
before update on transactions
for each row execute function set_updated_at();

-- Auto-create a profile when a Supabase auth user is created.
-- Default role = uploader; admin promotions happen via API.
-- search_path is pinned because SECURITY DEFINER functions default to
-- an empty path, which would make the `app_role` cast fail.
create or replace function handle_new_auth_user() returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  meta_role text := new.raw_user_meta_data->>'role';
  resolved_role public.app_role;
begin
  begin
    resolved_role := coalesce(meta_role::public.app_role, 'uploader'::public.app_role);
  exception when others then
    resolved_role := 'uploader'::public.app_role;
  end;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    resolved_role
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_auth_user();

-- Duplicate detection trigger
create or replace function detect_duplicate_invoice() returns trigger as $$
declare
  dup_id uuid;
begin
  if new.type in ('invoice_purchase','invoice_sales')
     and new.invoice_number is not null
     and new.vendor_name is not null then
    select id into dup_id from transactions
     where company_id = new.company_id
       and invoice_number = new.invoice_number
       and lower(coalesce(vendor_name,'')) = lower(coalesce(new.vendor_name,''))
       and id <> new.id
     limit 1;
    if dup_id is not null then
      new.is_duplicate := true;
      new.duplicate_of := dup_id;
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists tx_detect_dup on transactions;
create trigger tx_detect_dup
before insert or update on transactions
for each row execute function detect_duplicate_invoice();
