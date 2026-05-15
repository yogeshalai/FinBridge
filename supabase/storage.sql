-- ============================================================
-- Storage buckets + policies
-- Path convention:  <company_id>/<yyyy>/<mm>/<uuid>-<filename>
-- We rely on auth.uid() + can_access_company() to gate access.
-- ============================================================

insert into storage.buckets (id, name, public)
values
  ('invoices','invoices', false),
  ('reports','reports', false),
  ('salary-registers','salary-registers', false),
  ('bank-statements','bank-statements', false)
on conflict (id) do nothing;

-- Helper: company_id extracted from object path (first path segment)
create or replace function storage_company_id(path text) returns uuid
language sql immutable as $$
  select case
    when path is null or position('/' in path) = 0 then null::uuid
    else nullif(split_part(path,'/',1),'')::uuid
  end;
$$;

-- ---- SELECT (download) ----
drop policy if exists "fb_read_objects" on storage.objects;
create policy "fb_read_objects" on storage.objects for select
using (
  bucket_id in ('invoices','reports','salary-registers','bank-statements')
  and can_access_company(storage_company_id(name))
);

-- ---- INSERT (upload) ----
drop policy if exists "fb_insert_objects" on storage.objects;
create policy "fb_insert_objects" on storage.objects for insert
with check (
  bucket_id in ('invoices','reports','salary-registers','bank-statements')
  and can_access_company(storage_company_id(name))
);

-- ---- UPDATE / DELETE ----
drop policy if exists "fb_update_objects" on storage.objects;
create policy "fb_update_objects" on storage.objects for update
using (
  bucket_id in ('invoices','reports','salary-registers','bank-statements')
  and can_access_company(storage_company_id(name))
);

drop policy if exists "fb_delete_objects" on storage.objects;
create policy "fb_delete_objects" on storage.objects for delete
using (
  bucket_id in ('invoices','reports','salary-registers','bank-statements')
  and can_access_company(storage_company_id(name))
);
