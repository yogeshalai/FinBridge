-- ============================================================
-- Row Level Security policies for FinBridge
-- Strategy:
--   - Every table that holds tenant data has RLS enabled.
--   - We read the caller's profile via auth.uid() to determine
--     role + firm_id + company_id.
--   - Helper functions are SECURITY DEFINER so policies can use
--     them without recursive policy checks on `profiles`.
-- ============================================================

-- ---------- HELPERS ----------
create or replace function auth_role() returns app_role
language sql stable security definer as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function auth_firm_id() returns uuid
language sql stable security definer as $$
  select firm_id from public.profiles where id = auth.uid();
$$;

create or replace function auth_company_id() returns uuid
language sql stable security definer as $$
  select company_id from public.profiles where id = auth.uid();
$$;

create or replace function is_platform_admin() returns boolean
language sql stable security definer as $$
  select coalesce((select role from public.profiles where id = auth.uid()) = 'platform_admin', false);
$$;

create or replace function is_firm_member(target_firm uuid) returns boolean
language sql stable security definer as $$
  select coalesce(
    (select firm_id from public.profiles where id = auth.uid()) = target_firm
    or (select role from public.profiles where id = auth.uid()) = 'platform_admin',
    false);
$$;

create or replace function can_access_company(target_company uuid) returns boolean
language sql stable security definer as $$
  with me as (select role, firm_id, company_id from public.profiles where id = auth.uid())
  select case
    when (select role from me) = 'platform_admin' then true
    when (select role from me) in ('firm_admin','accountant')
      then exists (
        select 1 from companies c
         where c.id = target_company and c.firm_id = (select firm_id from me)
      )
    when (select role from me) in ('company_admin','uploader')
      then (select company_id from me) = target_company
    else false
  end;
$$;

-- ---------- ENABLE RLS ----------
alter table firms              enable row level security;
alter table companies          enable row level security;
alter table profiles           enable row level security;
alter table payment_heads      enable row level security;
alter table payment_sub_heads  enable row level security;
alter table documents          enable row level security;
alter table transactions       enable row level security;
alter table reports            enable row level security;
alter table audit_logs         enable row level security;
alter table notifications      enable row level security;
alter table categories         enable row level security;

-- ---------- FIRMS ----------
drop policy if exists firms_select on firms;
create policy firms_select on firms for select using (
  is_platform_admin() or id = auth_firm_id()
);
drop policy if exists firms_modify on firms;
create policy firms_modify on firms for all using (is_platform_admin())
with check (is_platform_admin());

-- ---------- COMPANIES ----------
drop policy if exists companies_select on companies;
create policy companies_select on companies for select using (
  is_platform_admin()
  or firm_id = auth_firm_id()
  or id = auth_company_id()
);
drop policy if exists companies_modify on companies;
create policy companies_modify on companies for all using (
  is_platform_admin()
  or (auth_role() = 'firm_admin' and firm_id = auth_firm_id())
) with check (
  is_platform_admin()
  or (auth_role() = 'firm_admin' and firm_id = auth_firm_id())
);

-- ---------- PROFILES ----------
drop policy if exists profiles_self_read on profiles;
create policy profiles_self_read on profiles for select using (
  id = auth.uid()
  or is_platform_admin()
  or (auth_role() in ('firm_admin','accountant') and firm_id = auth_firm_id())
  or (auth_role() = 'company_admin' and company_id = auth_company_id())
);
drop policy if exists profiles_self_update on profiles;
create policy profiles_self_update on profiles for update using (
  id = auth.uid() or is_platform_admin()
) with check (
  id = auth.uid() or is_platform_admin()
);
drop policy if exists profiles_insert on profiles;
create policy profiles_insert on profiles for insert with check (
  id = auth.uid() or is_platform_admin()
);

-- ---------- PAYMENT HEADS / SUB HEADS ----------
drop policy if exists ph_select on payment_heads;
create policy ph_select on payment_heads for select using (can_access_company(company_id));
drop policy if exists ph_modify on payment_heads;
create policy ph_modify on payment_heads for all using (
  is_platform_admin()
  or (auth_role() = 'firm_admin' and exists (select 1 from companies c where c.id = company_id and c.firm_id = auth_firm_id()))
) with check (
  is_platform_admin()
  or (auth_role() = 'firm_admin' and exists (select 1 from companies c where c.id = company_id and c.firm_id = auth_firm_id()))
);

drop policy if exists psh_select on payment_sub_heads;
create policy psh_select on payment_sub_heads for select using (
  exists (select 1 from payment_heads ph where ph.id = head_id and can_access_company(ph.company_id))
);
drop policy if exists psh_modify on payment_sub_heads;
create policy psh_modify on payment_sub_heads for all using (
  exists (select 1 from payment_heads ph
           where ph.id = head_id
             and (is_platform_admin()
                  or (auth_role() = 'firm_admin'
                      and exists (select 1 from companies c
                                   where c.id = ph.company_id
                                     and c.firm_id = auth_firm_id()))))
) with check (
  exists (select 1 from payment_heads ph
           where ph.id = head_id
             and (is_platform_admin()
                  or (auth_role() = 'firm_admin'
                      and exists (select 1 from companies c
                                   where c.id = ph.company_id
                                     and c.firm_id = auth_firm_id()))))
);

-- ---------- DOCUMENTS ----------
drop policy if exists docs_select on documents;
create policy docs_select on documents for select using (can_access_company(company_id));
drop policy if exists docs_insert on documents;
create policy docs_insert on documents for insert with check (can_access_company(company_id));
drop policy if exists docs_update on documents;
create policy docs_update on documents for update using (can_access_company(company_id))
with check (can_access_company(company_id));
drop policy if exists docs_delete on documents;
create policy docs_delete on documents for delete using (
  is_platform_admin()
  or (auth_role() in ('firm_admin','accountant','company_admin')
      and can_access_company(company_id))
);

-- ---------- TRANSACTIONS ----------
drop policy if exists tx_select on transactions;
create policy tx_select on transactions for select using (can_access_company(company_id));
drop policy if exists tx_insert on transactions;
create policy tx_insert on transactions for insert with check (can_access_company(company_id));
drop policy if exists tx_update on transactions;
create policy tx_update on transactions for update using (can_access_company(company_id))
with check (can_access_company(company_id));

-- ---------- REPORTS ----------
drop policy if exists reports_select on reports;
create policy reports_select on reports for select using (can_access_company(company_id));
drop policy if exists reports_insert on reports;
create policy reports_insert on reports for insert with check (
  (auth_role() in ('platform_admin','firm_admin','accountant'))
  and can_access_company(company_id)
);
drop policy if exists reports_update on reports;
create policy reports_update on reports for update using (
  (auth_role() in ('platform_admin','firm_admin','accountant'))
  and can_access_company(company_id)
) with check (
  (auth_role() in ('platform_admin','firm_admin','accountant'))
  and can_access_company(company_id)
);

-- ---------- AUDIT LOGS ----------
drop policy if exists audit_select on audit_logs;
create policy audit_select on audit_logs for select using (
  is_platform_admin()
  or (firm_id is not null and firm_id = auth_firm_id())
  or (company_id is not null and can_access_company(company_id))
);
drop policy if exists audit_insert on audit_logs;
create policy audit_insert on audit_logs for insert with check (true); -- inserts go via server

-- ---------- NOTIFICATIONS ----------
drop policy if exists notif_select on notifications;
create policy notif_select on notifications for select using (recipient_id = auth.uid());
drop policy if exists notif_update on notifications;
create policy notif_update on notifications for update using (recipient_id = auth.uid())
with check (recipient_id = auth.uid());
drop policy if exists notif_insert on notifications;
create policy notif_insert on notifications for insert with check (true);

-- ---------- CATEGORIES ----------
drop policy if exists cat_select on categories;
create policy cat_select on categories for select using (
  is_platform_admin() or firm_id = auth_firm_id() or firm_id is null
);
drop policy if exists cat_modify on categories;
create policy cat_modify on categories for all using (
  is_platform_admin()
  or (auth_role() = 'firm_admin' and firm_id = auth_firm_id())
) with check (
  is_platform_admin()
  or (auth_role() = 'firm_admin' and firm_id = auth_firm_id())
);
