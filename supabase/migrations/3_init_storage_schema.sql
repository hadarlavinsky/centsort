-- First, we need to remove the existing bucket if it exists.
-- This lets us reset the DB without having to manually delete the bucket.
do $$
begin
  if exists (
    select 1 from storage.buckets where id = 'receipts'
  ) then
    -- Delete all objects in bucket first
    delete from storage.objects where bucket_id = 'receipts';
    -- Then delete bucket
    delete from storage.buckets where id = 'receipts';
  end if;
end $$;

-- Create storage bucket with size and MIME type restrictions
insert into storage.buckets (
  id, 
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'receipts',
  'receipts',
  false, -- private: receipts are personal, so only their owner can see them
  5000000, -- 5MB in bytes (phone photos)
  array[
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
);

-- Security policy: Users can view only their own receipts.
-- Each user's files live in a folder named after their user id.
create policy "Users can view their own receipts"
on storage.objects for select
to authenticated
using (
  bucket_id = 'receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Security policy: Users can replace their own receipts (upload with upsert)
create policy "Users can update their own receipts"
on storage.objects for update
to authenticated
using (
  bucket_id = 'receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Security policy: Users can upload their own receipts
create policy "Users can upload their own receipts"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Security policy: Users can delete their own receipts
create policy "Users can delete their own receipts"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Function to delete expense storage object
create or replace function delete_receipt_storage_object()
returns trigger
security definer
set search_path = public
as $$
begin
  -- Only attempt to delete if there was an image
  -- The app already deletes the photo through the Storage API. This is a
  -- backup. Newer Supabase projects refuse direct deletes from storage
  -- tables, so a failure here must never stop the expense from being deleted.
  if old.receipt_url is not null then
    begin
      delete from storage.objects
      where bucket_id = 'receipts'
      and name = old.receipt_url;
    exception when others then
      raise notice 'Receipt % not deleted by SQL: %', old.receipt_url, SQLERRM;
    end;
  end if;
  
  return old;
end;
$$ language plpgsql;

-- Trigger to cleanup storage when expense is deleted
create trigger cleanup_receipt_on_expense_delete
  before delete on public.expenses
  for each row
  execute function delete_receipt_storage_object();

-- Grant necessary permissions
grant select, insert, update, delete on storage.objects to authenticated;
