-- Schemat docelowy do wdrożenia po zatwierdzeniu sprzedaży. Nie uruchamia płatności.
begin;
create schema if not exists commerce;
revoke all on schema commerce from public;
set local search_path to commerce, pg_catalog;
create table roles (name text primary key);
insert into roles values ('owner'),('admin'),('orders'),('production'),('editor'),('customer');
create table users (
  id uuid primary key default gen_random_uuid(), auth_subject text not null unique,
  email text not null, verified_at timestamptz, disabled_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index users_email on users(lower(email));
create table user_roles (
  user_id uuid references users on delete cascade,role_name text references roles,primary key(user_id,role_name)
);
create table customers (
  id uuid primary key default gen_random_uuid(), user_id uuid unique references users on delete set null,
  organization text, vat_id text, full_name text, phone text
);
create table addresses (
  id uuid primary key default gen_random_uuid(), customer_id uuid not null references customers on delete cascade,
  purpose text not null, name text not null, street text not null, postcode text not null, city text not null, country char(2) not null
);
create index addresses_by_customer on addresses(customer_id);
create table suppliers (id uuid primary key default gen_random_uuid(), name text not null unique, contact jsonb not null default '{}');
create table categories (id text primary key,parent_id text references categories,name text not null, check(parent_id<>id));
create table products (
  id text primary key, title text not null, description text, state text not null default 'draft' check(state in ('draft','published','archived')),
  seo jsonb not null default '{}', sync_locked boolean not null default false, featured boolean not null default false,
  gpsr jsonb, updated_at timestamptz not null default now()
);
create index products_list on products(state,featured desc,updated_at desc);
create index products_search on products using gin(to_tsvector('simple',title||' '||coalesce(description,'')));
create table product_categories (product_id text references products, category_id text references categories, primary key(product_id,category_id));
create index categories_lookup on product_categories(category_id,product_id);
create table product_variants (
  sku text primary key, product_id text not null references products, label text not null, ean text, attributes jsonb not null default '{}',
  gross_cents bigint check(gross_cents>0), vat numeric(5,2) check(vat between 0 and 100), currency char(3) not null default 'PLN' check(currency='PLN'),
  active boolean not null default false
);
create index variants_by_product on product_variants(product_id);
create index variants_by_ean on product_variants(ean);
create index variants_attributes on product_variants using gin(attributes);
create table product_images (sku text references product_variants, seq smallint, uri text not null, alt text not null, primary key(sku,seq));
create table supplier_products (
  supplier_id uuid references suppliers, source_id text, sku text not null references product_variants,
  source_url text not null, updated_at timestamptz not null, raw jsonb, primary key(supplier_id,source_id)
);
create table inventory (
  sku text primary key references product_variants, stock integer check(stock>=0), reserved integer not null default 0 check(reserved>=0),
  status text not null, updated_at timestamptz not null, check(stock is null or reserved<=stock)
);
create table price_history (
  id bigint generated always as identity primary key,sku text not null references product_variants,
  before_cents bigint check(before_cents>0),after_cents bigint check(after_cents>0),changed_at timestamptz not null default now(),
  changed_by uuid references users,source text not null
);
create index prices_by_sku on price_history(sku,changed_at desc);
create table personalization_templates (
  id uuid primary key default gen_random_uuid(),name text not null, rules jsonb not null, revision integer not null default 1
);
create table personalization_options (
  id uuid primary key default gen_random_uuid(), template_id uuid references personalization_templates,
  sku text references product_variants,category_id text references categories,gross_cents bigint check(gross_cents>=0), name text not null,
  check(num_nonnulls(sku,category_id)=1)
);
create table uploaded_files (
  id uuid primary key default gen_random_uuid(),owner_id uuid references users,private_path text not null unique,content_type text not null,
  bytes bigint not null check(bytes>0),scanned_at timestamptz,expires_at timestamptz,created_at timestamptz not null default now()
);
create table carts (
  id uuid primary key default gen_random_uuid(),customer_id uuid references customers,guest_hash text unique,
  updated_at timestamptz not null default now(),check(num_nonnulls(customer_id,guest_hash)=1)
);
create table cart_items (
  id uuid primary key default gen_random_uuid(),cart_id uuid not null references carts on delete cascade,sku text not null references product_variants,
  qty integer not null check(qty>0),quoted_cents bigint check(quoted_cents>0),config jsonb not null default '{}',file_id uuid references uploaded_files
);
create index cart_lines on cart_items(cart_id);
create table wishlists (customer_id uuid references customers on delete cascade,sku text references product_variants,primary key(customer_id,sku));
create table discounts (
  id uuid primary key default gen_random_uuid(),name text not null,active boolean not null default false,conditions jsonb not null,
  starts_at timestamptz,ends_at timestamptz,check(ends_at>starts_at)
);
create table coupons (code text primary key,discount_id uuid not null references discounts,usage_limit integer check(usage_limit>0));
create table quotes (
  id uuid primary key default gen_random_uuid(),customer_id uuid references customers,contact jsonb not null,brief jsonb not null,stage text not null,
  requested_at timestamptz not null default now(),valid_until date,gross_cents bigint check(gross_cents>0),accepted_at timestamptz
);
create table quote_items (
  id uuid primary key default gen_random_uuid(),quote_id uuid not null references quotes,sku text references product_variants,
  qty integer not null check(qty>0),snapshot jsonb not null,gross_cents bigint check(gross_cents>0)
);
create table orders (
  id uuid primary key default gen_random_uuid(),order_number text not null unique,idempotency_key uuid not null unique,
  customer_id uuid references customers,quote_id uuid unique references quotes,created_at timestamptz not null default now(),
  stage text not null,event_date date,shipping_address jsonb not null,invoice_address jsonb,contact jsonb not null,shipping_cents bigint not null check(shipping_cents>=0),
  discount_cents bigint not null default 0 check(discount_cents>=0),coupon_code text references coupons,
  total_cents bigint not null check(total_cents>0),currency char(3) not null default 'PLN' check(currency='PLN'),test boolean not null default true
);
create index order_history on orders(customer_id,created_at desc);
create index order_queue on orders(stage,created_at);
create table order_items (
  id uuid primary key default gen_random_uuid(),order_id uuid not null references orders,sku text not null references product_variants,
  qty integer not null check(qty>0),snapshot jsonb not null,unit_cents bigint not null check(unit_cents>0)
);
create index order_lines on order_items(order_id);
create table order_item_personalizations (
  id uuid primary key default gen_random_uuid(),item_id uuid not null references order_items,details jsonb not null,file_id uuid references uploaded_files,
  total_cents bigint not null check(total_cents>=0)
);
create table order_status_history (
  id bigint generated always as identity primary key,order_id uuid not null references orders,stage text not null,changed_at timestamptz not null default now(),actor uuid references users
);
create table payments (
  id uuid primary key default gen_random_uuid(),order_id uuid not null references orders,provider text not null,provider_ref text not null,
  amount_cents bigint not null check(amount_cents>0),state text not null,verified_at timestamptz,unique(provider,provider_ref)
);
create table payment_events (
  provider text,event_id text,payment_id uuid not null references payments,received_at timestamptz not null default now(),primary key(provider,event_id)
);
create table shipments (
  id uuid primary key default gen_random_uuid(),order_id uuid not null references orders,carrier text not null,tracking text,stage text not null,
  dispatched_at timestamptz,unique(carrier,tracking)
);
create table production_jobs (
  id uuid primary key default gen_random_uuid(),personalization_id uuid not null references order_item_personalizations,
  operator_id uuid references users,deadline timestamptz,stage text not null,notes text
);
create index job_queue on production_jobs(stage,deadline);
create table design_proofs (
  id uuid primary key default gen_random_uuid(),job_id uuid not null references production_jobs,revision integer not null check(revision>0),
  description text,file_id uuid references uploaded_files,created_at timestamptz not null default now(),unique(job_id,revision)
);
create table design_approvals (
  proof_id uuid primary key references design_proofs,accepted boolean not null,comment text,decided_at timestamptz not null default now(),actor uuid references users
);
create table reviews (
  id uuid primary key default gen_random_uuid(),item_id uuid not null unique references order_items,rating smallint not null check(rating between 1 and 5),
  body text not null,approved boolean not null default false,created_at timestamptz not null default now()
);
create table pages (
  slug text primary key,kind text not null check(kind in ('page','post','banner','faq')),body jsonb not null,editor uuid references users,published_at timestamptz
);
create table settings (key text primary key,value jsonb not null);
create table import_jobs (
  id uuid primary key default gen_random_uuid(),supplier_id uuid not null references suppliers,source_digest text not null,state text not null,
  row_cursor bigint not null default 0,attempts integer not null default 0,run_at timestamptz not null default now(),summary jsonb,unique(supplier_id,source_digest)
);
create index import_queue on import_jobs(state,run_at);
create table import_errors (
  job_id uuid references import_jobs,row_no bigint,reason text not null,primary key(job_id,row_no)
);
create table audit_logs (
  id bigint generated always as identity primary key,actor uuid references users,event text not null,subject text not null,created_at timestamptz not null default now()
);
create table consent_records (
  id uuid primary key default gen_random_uuid(),user_id uuid references users,order_id uuid references orders,subject_hash text,
  purpose text not null,policy_version text not null,granted boolean not null,recorded_at timestamptz not null default now(),
  check(num_nonnulls(user_id,order_id,subject_hash)>=1)
);
revoke all on all tables in schema commerce from public;
commit;
