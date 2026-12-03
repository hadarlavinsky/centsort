-- Enable required extensions
create extension if not exists "uuid-ossp";

-- User profile table (extends Supabase auth.users).
-- expenses_limit: how many expenses the user may add per month
-- (50 on the Free plan, 100000 on Premium; see 6_init_account_tier_triggers.sql).
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text,
  subscription_plan text check (subscription_plan in ('free', 'premium')) default 'free',
  expenses_limit integer default 50,
  stripe_customer_id text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);
