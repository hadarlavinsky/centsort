-- Usage tracking
create table public.usage_tracking (
  user_id uuid references public.profiles on delete cascade,
  year_month text,
  expenses_created integer default 0,
  primary key (user_id, year_month)
);

-- Function to increment expense count
create or replace function increment_expense_count() 
returns trigger
security definer
set search_path = public
as $$
begin
  insert into public.usage_tracking (user_id, year_month, expenses_created)
  values (NEW.user_id, to_char(NOW(), 'YYYY-MM'), 1)
  on conflict (user_id, year_month)
  do update set expenses_created = usage_tracking.expenses_created + 1;
  return NEW;
end;
$$ language plpgsql;

-- Trigger to increment expense count after expense creation
create trigger increment_expense_count_after_insert
  after insert on public.expenses
  for each row
  execute function increment_expense_count();

-- Security policy: Users can read their own usage tracking
create policy "Users can read own usage tracking"
on public.usage_tracking for select
using (auth.uid() = user_id);

-- Enable RLS
alter table public.usage_tracking enable row level security;