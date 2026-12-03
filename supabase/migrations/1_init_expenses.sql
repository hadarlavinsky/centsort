-- Expenses: one row per purchase.
--
-- amount       the price in US dollars, e.g. 12.50
-- store        where the money was spent, e.g. "Starbucks"
-- expense_date the day of the purchase
-- note         optional details, e.g. "coffee with Dana"
-- category     chosen by the AI (create-expense-with-ai), the user can change it
-- receipt_url  path of the receipt photo in the "receipts" Storage bucket
create table public.expenses (
  expense_id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles on delete cascade,
  amount numeric(10, 2) not null check (amount > 0 and amount < 1000000),
  store text not null check (char_length(store) between 1 and 120),
  expense_date date not null default current_date,
  note text check (char_length(note) <= 1000),
  category text check (category in (
    'food', 'groceries', 'transport', 'rent', 'bills', 'shopping',
    'entertainment', 'health', 'education', 'travel', 'other'
  )),
  receipt_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);
