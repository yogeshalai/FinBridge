-- ============================================================
-- Demo seed data for FinBridge
-- Run AFTER schema.sql + rls.sql + storage.sql
--
-- Demo accounts to create in Supabase Auth (Dashboard > Auth > Users):
--   platform@finbridge.demo / Demo@12345   (role: platform_admin)
--   admin@summitca.demo     / Demo@12345   (role: firm_admin,   firm: Summit CA)
--   reviewer@summitca.demo  / Demo@12345   (role: accountant,   firm: Summit CA)
--   admin@acme.demo         / Demo@12345   (role: company_admin,company: Acme)
--   uploader@acme.demo      / Demo@12345   (role: uploader,     company: Acme)
--
-- The `scripts/seed.ts` helper handles user creation + role wiring
-- automatically. This SQL file seeds firms/companies/payment heads etc.
-- ============================================================

-- ---------- FIRMS ----------
insert into firms (id, name, slug, contact_email, address) values
  ('11111111-1111-1111-1111-111111111111','Summit CA Partners','summit-ca','admin@summitca.demo','Mumbai, India'),
  ('22222222-2222-2222-2222-222222222222','Northpoint Advisors','northpoint','hello@northpoint.demo','Bengaluru, India')
on conflict (id) do nothing;

-- ---------- COMPANIES ----------
insert into companies (id, firm_id, name, legal_name, gstin, pan, business_type, industry, contact_email)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','11111111-1111-1111-1111-111111111111','Acme Manufacturing','Acme Mfg Pvt Ltd','27AAAPL1234C1ZV','AAAPL1234C','manufacturing','Industrial Equipment','admin@acme.demo'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','11111111-1111-1111-1111-111111111111','Lumen IT Services','Lumen Software Pvt Ltd','29AABCL5678D1Z3','AABCL5678D','it_services','Software Services','finance@lumen.demo'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc','22222222-2222-2222-2222-222222222222','Bluewave Retail','Bluewave Retail Ltd','06AAEPQ9999R1Z9','AAEPQ9999R','retail','Consumer Retail','accounts@bluewave.demo')
on conflict (id) do nothing;

-- ---------- PAYMENT HEADS (Acme - Manufacturing) ----------
insert into payment_heads (id, company_id, name, code, is_income, sort_order) values
  ('10000000-0000-0000-0000-000000000001','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','Raw Materials','RM',false,1),
  ('10000000-0000-0000-0000-000000000002','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','Utilities','UTIL',false,2),
  ('10000000-0000-0000-0000-000000000003','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','Salaries & Wages','SAL',false,3),
  ('10000000-0000-0000-0000-000000000004','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','Logistics & Freight','LOG',false,4),
  ('10000000-0000-0000-0000-000000000005','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','Sales Revenue','REV',true,5)
on conflict (id) do nothing;

insert into payment_sub_heads (id, head_id, name, sort_order) values
  ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Steel & Metals',1),
  ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','Plastic Components',2),
  ('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002','Electricity',1),
  ('20000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000002','Water',2),
  ('20000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000003','Production Staff',1),
  ('20000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000003','Admin Staff',2),
  ('20000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-000000000004','Inbound Freight',1),
  ('20000000-0000-0000-0000-000000000008','10000000-0000-0000-0000-000000000004','Outbound Freight',2)
on conflict (id) do nothing;

-- ---------- PAYMENT HEADS (Lumen - IT) ----------
insert into payment_heads (id, company_id, name, code, is_income, sort_order) values
  ('11000000-0000-0000-0000-000000000001','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','Software Subscriptions','SUB',false,1),
  ('11000000-0000-0000-0000-000000000002','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','Cloud & Hosting','CLD',false,2),
  ('11000000-0000-0000-0000-000000000003','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','Salaries','SAL',false,3),
  ('11000000-0000-0000-0000-000000000004','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','Travel','TRV',false,4),
  ('11000000-0000-0000-0000-000000000005','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','Client Revenue','REV',true,5)
on conflict (id) do nothing;

-- ---------- CATEGORIES (shared catalog) ----------
insert into categories (firm_id, name, color, icon) values
  ('11111111-1111-1111-1111-111111111111','Travel','#0EA5E9','plane'),
  ('11111111-1111-1111-1111-111111111111','Utilities','#F59E0B','bolt'),
  ('11111111-1111-1111-1111-111111111111','Salaries','#10B981','users'),
  ('11111111-1111-1111-1111-111111111111','Office Expenses','#8B5CF6','briefcase'),
  ('11111111-1111-1111-1111-111111111111','Subscriptions','#EC4899','repeat'),
  ('11111111-1111-1111-1111-111111111111','Raw Materials','#EF4444','package'),
  ('11111111-1111-1111-1111-111111111111','Logistics','#6366F1','truck')
on conflict do nothing;

-- ---------- DEMO TRANSACTIONS (Acme) ----------
insert into transactions
  (id, company_id, type, status, vendor_name, vendor_gstin, invoice_number, invoice_date,
   subtotal, tax_amount, total_amount, currency, category, ai_confidence, payment_head_id)
values
  (gen_random_uuid(),'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','invoice_purchase','accepted',
   'SteelCorp Industries','27AABCS1234E1Z2','SC-2026-0411','2026-04-12',
   145000,26100,171100,'INR','Raw Materials',0.96,'10000000-0000-0000-0000-000000000001'),
  (gen_random_uuid(),'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','invoice_purchase','under_review',
   'PowerGrid Utility','27AABCP9999F1Z1','PG-04-3321','2026-04-05',
   38400,6912,45312,'INR','Utilities',0.88,'10000000-0000-0000-0000-000000000002'),
  (gen_random_uuid(),'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','invoice_sales','accepted',
   'Tata Motors','27AAACT2727Q1ZW','ACM-INV-1042','2026-04-18',
   620000,111600,731600,'INR','Sales Revenue',0.99,'10000000-0000-0000-0000-000000000005'),
  (gen_random_uuid(),'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','payment_receipt','accepted',
   'Tata Motors',null,'RCPT-9981','2026-04-22',
   500000,0,500000,'INR','Sales Revenue',0.97,'10000000-0000-0000-0000-000000000005'),
  (gen_random_uuid(),'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','salary_register','accepted',
   'Internal - Payroll',null,'PAY-2026-04','2026-04-30',
   1820000,0,1820000,'INR','Salaries',0.99,'10000000-0000-0000-0000-000000000003'),
  (gen_random_uuid(),'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','invoice_purchase','ai_processed',
   'BlueDart Logistics','29AABCB7878F1Z9','BD/04/8821','2026-04-25',
   18500,3330,21830,'INR','Logistics',0.92,'10000000-0000-0000-0000-000000000004'),
  (gen_random_uuid(),'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','invoice_purchase','rejected',
   'Unknown Vendor',null,'???','2026-04-02',
   9999,0,9999,'INR',null,0.41,null),
  (gen_random_uuid(),'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','bank_statement','accepted',
   'HDFC Bank',null,'STMT-APR-2026','2026-04-30',
   null,null,null,'INR',null,0.98,null);
