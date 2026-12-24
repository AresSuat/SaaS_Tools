alter table accounts add column if not exists stripe_customer_id text;
alter table accounts add column if not exists stripe_subscription_id text;
alter table accounts add column if not exists subscription_status text not null default 'none';
alter table accounts add column if not exists current_period_end timestamptz;

create index if not exists accounts_stripe_customer_idx on accounts (stripe_customer_id);
create index if not exists accounts_stripe_subscription_idx on accounts (stripe_subscription_id);
