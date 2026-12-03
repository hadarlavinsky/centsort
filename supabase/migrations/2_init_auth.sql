
-- Function to create profile for new (auth) users
create or replace function public.handle_new_user() 
returns trigger
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, name)
  values (new.id, new.raw_user_meta_data->>'name');
  return new;
end;
$$ language plpgsql;

-- Trigger to create profile for new (auth) users
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Security policy: Users can read their own profile
create policy "Users can read own profile"
on public.profiles for select
using (auth.uid() = user_id);

-- Security policy: Users can CRUD their own expenses
create policy "Users can CRUD own expenses"
on public.expenses for all
using (auth.uid() = user_id);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.expenses enable row level security;

-- Optimization: an index on user_id and expense_date to list expenses efficiently.
CREATE INDEX idx_expenses_user_date 
ON public.expenses(user_id, expense_date DESC);

