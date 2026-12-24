create table if not exists accounts (
  owner text primary key,
  plan text not null default 'starter',
  upgrade_status text not null default 'none',
  upgrade_requested_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists clients (
  id text primary key,
  owner text not null,
  name text not null,
  email text not null,
  company text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists clients_owner_idx on clients (owner);

create table if not exists quotes (
  id text primary key,
  owner text not null,
  client_id text not null references clients (id),
  number text not null,
  seq integer not null,
  currency text not null,
  status text not null,
  notes text not null default '',
  converted_invoice_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner, seq)
);

create index if not exists quotes_owner_idx on quotes (owner);
create index if not exists quotes_client_idx on quotes (client_id);

create table if not exists quote_items (
  id text primary key,
  quote_id text not null references quotes (id) on delete cascade,
  position integer not null,
  description text not null,
  quantity numeric(12, 2) not null,
  unit_price_cents integer not null
);

create index if not exists quote_items_quote_idx on quote_items (quote_id);

create table if not exists invoices (
  id text primary key,
  owner text not null,
  client_id text not null references clients (id),
  quote_id text references quotes (id),
  number text not null,
  seq integer not null,
  currency text not null,
  status text not null,
  due_date date not null,
  issued_at date not null default current_date,
  paid_at timestamptz,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner, seq)
);

create index if not exists invoices_owner_idx on invoices (owner);
create index if not exists invoices_client_idx on invoices (client_id);

create table if not exists invoice_items (
  id text primary key,
  invoice_id text not null references invoices (id) on delete cascade,
  position integer not null,
  description text not null,
  quantity numeric(12, 2) not null,
  unit_price_cents integer not null
);

create index if not exists invoice_items_invoice_idx on invoice_items (invoice_id);

create table if not exists reminders (
  id text primary key,
  owner text not null,
  invoice_id text not null references invoices (id) on delete cascade,
  body text not null,
  marked_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists reminders_invoice_idx on reminders (invoice_id);
create index if not exists reminders_owner_idx on reminders (owner);
